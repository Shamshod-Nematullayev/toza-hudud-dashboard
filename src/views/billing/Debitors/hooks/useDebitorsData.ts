import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'react-toastify';

import api from 'utils/api';
import { socket } from 'utils/socket';
import { useServerDataGrid } from 'hooks/useServerDataGrid';
import useCustomizationStore from 'store/customizationStore';
import { Debitor, DebitorStats, INIT_FILTERS, SmsBalance } from '../constants';

export function useDebitorsData() {
  const [refreshState, setRefreshState] = React.useState(false);
  const refresh = () => setRefreshState((p) => !p);

  const { user, company, setCompany } = useCustomizationStore();
  const isProductAdmin = user?.roles?.includes('product_admin');
  const hasTargetCompanyOverride = typeof window !== 'undefined' && Boolean(localStorage.getItem('targetCompanyId'));
  const isPremiumCompany =
    Boolean(company?.premium) || (Boolean(isProductAdmin) && !hasTargetCompanyOverride && company?.premium !== false);

  React.useEffect(() => {
    if (company?.premium === undefined) {
      api
        .get('/auth/company')
        .then(({ data }) => {
          if (data?.company) {
            setCompany({
              ...data.company,
              billingAdminName: data.company.billingAdmin?.fullName,
              gpsOperatorName: data.company.gpsOperator?.fullName,
              managerName: data.company.manager?.fullName
            });
          }
        })
        .catch(() => {});
    }
  }, [company?.premium, setCompany]);

  const [draft, setDraft] = React.useState(INIT_FILTERS);
  const [applied, setApplied] = React.useState(INIT_FILTERS);
  const [search, setSearch] = React.useState('');
  const [appliedSearch, setAppliedSearch] = React.useState('');

  const activeFilterCount =
    applied.status.length +
    applied.hetAccountStatus.length +
    applied.phoneStatus.length +
    (applied.debtFrom ? 1 : 0) +
    (applied.debtTo ? 1 : 0);

  const [smsbal, setSmsbal] = React.useState<SmsBalance | null>(null);
  const [smsLoad, setSmsLoad] = React.useState(false);

  const fetchSmsBalance = React.useCallback(async () => {
    setSmsLoad(true);
    try {
      const { data } = await api.get('/sms-service/balance');
      if (data && typeof data.balance === 'number') {
        setSmsbal({
          amount: data.balance,
          estimatedMessages: Math.floor(data.balance / 120)
        });
      }
    } catch {
      setSmsbal(null);
    } finally {
      setSmsLoad(false);
    }
  }, []);

  React.useEffect(() => {
    fetchSmsBalance();
  }, [fetchSmsBalance]);

  const [stats, setStats] = React.useState<DebitorStats | null>(null);

  React.useEffect(() => {
    const handleJobProgress = (data: any) => {
      if (data && data.stopped) {
        refresh();
        return;
      }
      if (data && data.progress === 100) {
        toast.success("Job jarayoni yakunlandi. Ma'lumotlar va statistika yangilandi.");
        refresh();
        if (
          data.type === 'processDebitorsPhoneAndSms' ||
          data.type === 'processDebitorsBlockingWorkflow' ||
          data.type?.toLowerCase().includes('sms')
        ) {
          fetchSmsBalance();
        }
      }
    };

    const handleNotification = (data: any) => {
      if (data && data.message && (data.message.includes('debitor') || data.message.includes('monitoring'))) {
        refresh();
      }
    };

    socket.on('job-progress', handleJobProgress);
    socket.on('notification', handleNotification);

    return () => {
      socket.off('job-progress', handleJobProgress);
      socket.off('notification', handleNotification);
    };
  }, [fetchSmsBalance]);

  const { dataGridProps } = useServerDataGrid(
    async ({ limit, page, sortDirection, sortField }) => {
      const { data } = await api.get('/debitors', {
        params: {
          page,
          limit,
          sortField,
          sortDirection,
          search: appliedSearch || undefined,
          status: applied.status.length > 0 ? applied.status.join(',') : undefined,
          hetAccountStatus: applied.hetAccountStatus.length > 0 ? applied.hetAccountStatus.join(',') : undefined,
          phoneStatus: applied.phoneStatus.length > 0 ? applied.phoneStatus.join(',') : undefined,
          debtAmountFrom: applied.debtFrom || undefined,
          debtAmountTo: applied.debtTo || undefined
        }
      });
      return { data: data.data, meta: data.meta };
    },
    [],
    25,
    { refreshState, applied, appliedSearch }
  );

  React.useEffect(() => {
    api
      .get('/debitors/stats')
      .then(({ data }) => {
        const s = data.data;
        const statusMap = Object.fromEntries(
          (s.statusStatistics || []).map((x: any) => [x._id, { count: x.count, summ: x.totalDebt || 0 }])
        );
        const hetMap = Object.fromEntries(
          (s.hetAccountStatistics || []).map((x: any) => [x._id, { count: x.count, summ: x.totalDebt || 0 }])
        );
        const phoneMap = Object.fromEntries(
          (s.phoneStatistics || s.phoneStatusStatistics || []).map((x: any) => [x._id, { count: x.count, summ: x.totalDebt || 0 }])
        );

        const needsHetSyncConfirmed = s.needsHetSyncStatistics?.confirmed || { count: 0, summ: 0 };
        const needsHetSyncNotFound = s.needsHetSyncStatistics?.not_found || { count: 0, summ: 0 };
        const needsHetSyncNew = s.needsHetSyncStatistics?.new || { count: 0, summ: 0 };

        const readyToBlockConfirmed = s.readyToBlockStatistics?.confirmed || { count: 0, summ: 0 };
        const readyToBlockNeedsHetSync = s.readyToBlockStatistics?.needs_het_sync || { count: 0, summ: 0 };

        const getStat = (map: Record<string, any>, key: string) => map[key] || { count: 0, summ: 0 };

        setStats({
          totalDebtors: {
            count: s.summary?.totalDebtors || 0,
            summ: s.summary?.grandTotalDebt || 0
          },
          debt_identified: getStat(statusMap, 'data_needs_attention'),
          awaiting_het_sync: getStat(phoneMap, 'needs_het_sync'),
          no_het_account: getStat(hetMap, 'not_found'),
          sms_sent: getStat(phoneMap, 'checking'),
          ready_to_block: getStat(statusMap, 'ready_to_block'),
          blocked: getStat(statusMap, 'blocked'),
          resolved: getStat(statusMap, 'resolved'),
          no_phone: getStat(phoneMap, 'not_found'),
          phoneStatus: {
            checking: getStat(phoneMap, 'checking'),
            confirmed_previously: getStat(phoneMap, 'confirmed_previously'),
            confirmed_this_cycle: getStat(phoneMap, 'confirmed_this_cycle'),
            het_synced: getStat(phoneMap, 'het_synced'),
            needs_het_sync: getStat(phoneMap, 'needs_het_sync'),
            new: getStat(phoneMap, 'new'),
            not_found: getStat(phoneMap, 'not_found')
          },
          needsHetSyncBreakdown: {
            confirmed: needsHetSyncConfirmed,
            unconfirmed: {
              count: (needsHetSyncNotFound.count || 0) + (needsHetSyncNew.count || 0),
              summ: (needsHetSyncNotFound.summ || 0) + (needsHetSyncNew.summ || 0)
            }
          },
          readyToBlockBreakdown: {
            confirmed: readyToBlockConfirmed,
            needs_het_sync: readyToBlockNeedsHetSync
          }
        });
      })
      .catch(() => setStats(null));
  }, [refreshState]);

  const handleQuickFilter = (newFilters: { status?: string[]; hetAccountStatus?: string[]; phoneStatus?: string[] }) => {
    const updated = {
      status: newFilters.status || [],
      hetAccountStatus: newFilters.hetAccountStatus || [],
      phoneStatus: newFilters.phoneStatus || [],
      debtFrom: applied.debtFrom,
      debtTo: applied.debtTo
    };
    setDraft(updated);
    setApplied(updated);
    refresh();
  };

  const applyFilters = () => {
    setApplied(draft);
    refresh();
  };

  const resetFilters = () => {
    setDraft(INIT_FILTERS);
    setApplied(INIT_FILTERS);
    refresh();
  };

  const applySearch = () => {
    setAppliedSearch(search);
    refresh();
  };

  const clearSearch = () => {
    setSearch('');
    setAppliedSearch('');
    refresh();
  };

  const fetchExcelFile = async () => {
    const sortItem = dataGridProps.sortModel?.[0];
    const response = await api.get('/debitors/excel', {
      params: {
        page: 0,
        limit: 0,
        sortField: sortItem?.field || undefined,
        sortDirection: sortItem?.sort || undefined,
        search: appliedSearch || undefined,
        status: applied.status.length > 0 ? applied.status.join(',') : undefined,
        hetAccountStatus: applied.hetAccountStatus.length > 0 ? applied.hetAccountStatus.join(',') : undefined,
        phoneStatus: applied.phoneStatus.length > 0 ? applied.phoneStatus.join(',') : undefined,
        debtAmountFrom: applied.debtFrom || undefined,
        debtAmountTo: applied.debtTo || undefined
      },
      responseType: 'blob'
    });
    return response.data;
  };

  const { mutate: downloadExcel, isPending: isExcelPending } = useMutation({
    mutationFn: fetchExcelFile,
    onSuccess: (data) => {
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Debitors_Report_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
    onError: (error) => {
      console.error('Excel yuklashda xatolik:', error);
    }
  });

  const [selectedDebitor, setSelectedDebitor] = React.useState<Debitor | null>(null);
  const handleClickShow = (id: string) => {
    setSelectedDebitor(dataGridProps.rows?.find((r) => r._id === id) || null);
  };

  return {
    isPremiumCompany,
    draft,
    setDraft,
    search,
    setSearch,
    activeFilterCount,
    smsbal,
    smsLoad,
    fetchSmsBalance,
    stats,
    dataGridProps,
    refresh,
    handleQuickFilter,
    applyFilters,
    resetFilters,
    applySearch,
    clearSearch,
    downloadExcel,
    isExcelPending,
    selectedDebitor,
    setSelectedDebitor,
    handleClickShow
  };
}
