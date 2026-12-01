import { DataGrid } from '@mui/x-data-grid';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { davrToMonth, IRecalculationPeriod, periodMonthRange, useStore } from './useStore';
import api from 'utils/api';
import { alpha, Box, Chip, CircularProgress, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import { colors } from 'store/constant';
import { IconEye, IconEyeClosed } from '@tabler/icons-react';
import { TableChartOutlined } from '@mui/icons-material';
import { AbonentDetails, IRowDhj } from 'types/billing';
import { CompactKeyValue } from 'ui-component/CompactKeyValue';
import { useLocation } from 'react-router-dom';
import { getTarifElement } from 'ui-component/cards/RecalculatorAbonent';

interface IRow {
  id: number;
  davr: string;
  saldo_n: number;
  nachis: number;
  saldo_k: number;
  akt: number;
  yashovchilar_soni: number;
  allPaymentsSum: number;
}

const fmt = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('ru-RU') : String(v ?? ''));

interface DHJTableProps {
  abonentData: AbonentDetails;
  label?: string;
  /**
   * Ikkinchi abonent jadvali (yashovchi ko'chirishda qabul qiluvchi): oldindan ko'rish store dagi asosiy
   * abonent ma'lumotlaridan emas, shu yerdan olinadi va store.rowsDhjTable ga yozilmaydi.
   */
  preview?: { periods: IRecalculationPeriod[]; inhabitant: number; aktTotal: number };
  /** Ikkilamchi abonent jadvali (dvaynik): asosiy abonent DHJ holatini buzmaydi */
  isSecondary?: boolean;
}

const DHJ_PREVIEW_SIZE = 15;
// Orqa fondagi so'rovlar uchun yuqori chegara: tozamakon javob bermay qolsa "Fonda yuklanmoqda" abadiy aylanib turmasin
const DHJ_BACKGROUND_TIMEOUT = 60_000;

function DHJTable({ abonentData, label, preview, isSecondary = false }: DHJTableProps) {
  const [rowsDhjTable, setRowsDhjTable] = useState<IRow[]>([]);
  const [rowsPreviewTable, setRowsPreviewTable] = useState<IRow[]>([]);
  const [isDhjLoading, setIsDhjLoading] = useState(false);
  const [isBackgroundLoading, setIsBackgroundLoading] = useState(false);
  const dhjReqIdRef = useRef(0);
  const lastReloadNonceRef = useRef(-1);

  const isMainStoreOwner = !preview && !isSecondary;

  const storePeriods = useStore((s) => s.recalculationPeriods);
  const storeInhabitantInput = useStore((s) => s.yashovchiSoniInput);
  const storeAktTotal = useStore((s) => s.aktSumma.total);
  const hisoblandiJadval = useStore((s) => s.hisoblandiJadval);
  const aktType = useStore((s) => s.aktType);
  const isGlobalAbonent = useStore((s) => s.isGlobalAbonent);
  const isGlobalAbonent2 = useStore((s) => s.isGlobalAbonent2);
  const dhjReloadNonce = useStore((s) => s.dhjReloadNonce);

  const { t } = useTranslation();
  const periods = preview ? preview.periods : storePeriods;
  const inhabitantInput = preview ? String(preview.inhabitant) : storeInhabitantInput;
  const aktTotal = preview ? preview.aktTotal : storeAktTotal;

  const [show, setShow] = useState(false);

  const location = useLocation();
  const dhjRows = location.state?.dhjRows;

  useEffect(() => {
    if (dhjRows) {
      setRowsDhjTable(dhjRows);
    }
  }, []);

  useEffect(() => {
    const state = useStore.getState();
    if (state.hisoblandiJadval.length === 0) {
      state.setIsTariffLoading(true);
      api
        .get('/billing/get-tariffs', { headers: { 'hide-error': 'true' } })
        .then((res) => {
          const tariffs = res.data?.tariffs || [];
          let result = [
            {
              month: 1,
              year: 2019,
              hisoblandi: 2000,
              withQQS: 2000
            }
          ];
          for (let tariff of tariffs) {
            result.push(
              ...getTarifElement(tariff).filter((row) => result.find((r) => r.month == row.month && r.year == row.year) == undefined)
            );
          }
          const st = useStore.getState();
          st.setHisoblandiJadval(result.sort((r1, r2) => r1.year - r2.year || r1.month - r2.month));
          st.setIsTariffLoaded(true);
          st.setIsTariffLoading(false);
        })
        .catch((err) => {
          console.warn('Tariflar yuklanmadi, standart tariflar ishlatilmoqda:', err);
          const st = useStore.getState();
          if (st.hisoblandiJadval.length === 0) {
            st.setHisoblandiJadval([
              { month: 1, year: 2019, hisoblandi: 2000, withQQS: 2000 },
              { month: 1, year: 2024, hisoblandi: 4000, withQQS: 4000 }
            ]);
          }
          st.setIsTariffLoaded(true);
          st.setIsTariffLoading(false);
        });
    } else {
      state.setIsTariffLoaded(true);
    }
  }, []);

  const handleClickShow = () => {
    setShow(!show);
  };

  useEffect(() => {
    const st = useStore.getState();
    // Agar abonent barcha tashkilotlar bo'yicha tortilgan bo'lsa, DHJ jadvali allaqachon store.rowsDhjTable da to'liq 2019-hozirgacha mavjud
    const isGlobal = isSecondary || label?.includes('Ikkilamchi') ? isGlobalAbonent2 : isGlobalAbonent;

    // Har yangi effekt avvalgi so'rovlarni bekor qiladi (eski javoblar holatni buzmasin)
    const currentReqId = ++dhjReqIdRef.current;

    if (!abonentData?.accountNumber || !(abonentData?.id > 0)) {
      setRowsDhjTable([]);
      if (isMainStoreOwner) {
        st.clearDhjState();
      }
      setIsDhjLoading(false);
      setIsBackgroundLoading(false);
      lastReloadNonceRef.current = dhjReloadNonce;
      return;
    }

    if (isGlobal && !isSecondary && !preview && st.rowsDhjTable.length > 0) {
      setRowsDhjTable(st.rowsDhjTable);
      if (st.dhjResidentId !== abonentData.id || !st.isDhjFullyLoaded || st.isDhjLoading) {
        st.setRowsDhjTable(st.rowsDhjTable, abonentData.id, true);
      }
      setIsDhjLoading(false);
      setIsBackgroundLoading(false);
      lastReloadNonceRef.current = dhjReloadNonce;
      return;
    }

    // Agar asosiy abonentning DHJ jadvali allaqachon to'liq yuklangan bo'lsa (masalan, tab almashtirilganda), qayta yuklamaymiz
    const isForceReload = lastReloadNonceRef.current !== dhjReloadNonce;
    lastReloadNonceRef.current = dhjReloadNonce;

    if (
      isMainStoreOwner &&
      !isForceReload &&
      st.dhjResidentId === abonentData.id &&
      st.isDhjFullyLoaded &&
      !st.isDhjLoading &&
      !st.dhjError
    ) {
      setRowsDhjTable(st.rowsDhjTable);
      setIsDhjLoading(false);
      setIsBackgroundLoading(false);
      return;
    }

    setIsDhjLoading(true);
    if (isMainStoreOwner) {
      st.startDhjLoading(abonentData.id);
    }
    // To'liq yuklash tugaganini belgilaydi: agar u 15 qatorli so'rovdan oldin qaytsa,
    // kechikkan 15 qatorli javob to'liq jadvalni qisqartirmasin va "Fonda yuklanmoqda" qayta yoqilmasin.
    let fullLoaded = false;

    const mapRowList = (list: IRowDhj[]) =>
      list.map((row, i) => ({
        id: i + 1,
        davr: row.period,
        saldo_n: row.nSaldo,
        nachis: row.accrual,
        saldo_k: row.kSaldo,
        akt: row.actAmount,
        yashovchilar_soni: row.inhabitantCount,
        allPaymentsSum: row.allPaymentsSum
      }));

    // 1-bosqich: Dastlabki 15 qatorni (oxirgi davrlar) bir zumda (200-300ms) yuklab ko'rsatish
    api
      .get('/billing/get-abonent-dxj-by-id', {
        params: {
          residentId: abonentData.id,
          page: 1,
          size: DHJ_PREVIEW_SIZE
        }
      })
      .then(({ data }) => {
        if (currentReqId !== dhjReqIdRef.current || fullLoaded) return;
        if (data?.ok && Array.isArray(data.rows) && data.rows.length > 0) {
          const mapped = mapRowList(data.rows);
          setRowsDhjTable(mapped);
          if (isMainStoreOwner) useStore.getState().setRowsDhjTable(mapped, abonentData.id, false);
          setIsDhjLoading(false);
          setIsBackgroundLoading(true);
        }
      })
      .catch(() => {});

    // 2-bosqich: Barcha tarixiy qatorlarni orqa fonda parallel yuklash
    const size = 100;
    api
      .get('/billing/get-abonent-dxj-by-id', {
        params: {
          residentId: abonentData.id,
          page: 1,
          size
        },
        timeout: DHJ_BACKGROUND_TIMEOUT
      })
      .then(async ({ data }) => {
        if (currentReqId !== dhjReqIdRef.current) return;
        if (!data?.ok) {
          fullLoaded = true;
          setIsDhjLoading(false);
          setIsBackgroundLoading(false);
          if (isMainStoreOwner) useStore.getState().setDhjError(data?.message || "DHJ ma'lumotlarini yuklashda xatolik");
          return toast.error(data?.message || "DHJ ma'lumotlarini yuklashda xatolik");
        }

        let allRows: IRowDhj[] = data.rows || [];
        const total = data.meta?.total || allRows.length;
        const totalPages = Math.ceil(total / size);

        if (totalPages > 1) {
          const restPages = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              api
                .get('/billing/get-abonent-dxj-by-id', {
                  params: { residentId: abonentData.id, page: i + 2, size },
                  timeout: DHJ_BACKGROUND_TIMEOUT
                })
                .then((res) => res.data)
                .catch(() => null)
            )
          );

          if (currentReqId !== dhjReqIdRef.current) return;
          for (const p of restPages) {
            if (p?.ok && Array.isArray(p.rows)) {
              allRows = allRows.concat(p.rows);
            }
          }
        }

        fullLoaded = true;
        const fullMapped = mapRowList(allRows);
        setRowsDhjTable(fullMapped);
        if (isMainStoreOwner) {
          useStore.getState().setRowsDhjTable(fullMapped, abonentData.id, true);
        } else if (isSecondary) {
          useStore.getState().setDhjResidentId2(abonentData.id);
          useStore.getState().setDhj2FullyLoaded(true);
        }
        setIsDhjLoading(false);
        setIsBackgroundLoading(false);
      })
      .catch(() => {
        if (currentReqId !== dhjReqIdRef.current) return;
        fullLoaded = true;
        setIsDhjLoading(false);
        setIsBackgroundLoading(false);
        if (isMainStoreOwner) {
          useStore.getState().setDhjError("DHJ tarixini to'liq yuklab bo'lmadi");
        }
        toast.warn("DHJ tarixining to'liq qismini yuklab bo'lmadi");
      });
  }, [abonentData?.id, abonentData?.accountNumber, isGlobalAbonent, isGlobalAbonent2, isMainStoreOwner, isSecondary, preview, dhjReloadNonce]);

  useEffect(() => {
    if (show && rowsDhjTable.length) {
      const now = new Date();
      let currentTariff = hisoblandiJadval.find((t) => t.year === now.getFullYear() && t.month === now.getMonth() + 1);
      if (!currentTariff && hisoblandiJadval.length > 0) {
        currentTariff = hisoblandiJadval[hisoblandiJadval.length - 1];
      }
      const hisoblandi = currentTariff?.hisoblandi ?? 0;

      const isViza = aktType === 'viza';
      const hasInhabitantInput =
        !isViza &&
        inhabitantInput !== '' &&
        inhabitantInput !== null &&
        inhabitantInput !== undefined &&
        !isNaN(Number(inhabitantInput));

      const previewYashovchilar = hasInhabitantInput
        ? Number(inhabitantInput)
        : (rowsDhjTable[0].yashovchilar_soni ?? abonentData?.house?.inhabitantCnt ?? 0);

      const previewNachis = hasInhabitantInput ? Number(inhabitantInput) * hisoblandi : rowsDhjTable[0].nachis;

      const kSaldo =
        previewNachis +
        rowsDhjTable[0].saldo_n -
        rowsDhjTable[0].allPaymentsSum -
        rowsDhjTable[0].akt -
        aktTotal;

      setRowsPreviewTable([
        {
          id: 1,
          davr: rowsDhjTable[0].davr,
          saldo_n: rowsDhjTable[0].saldo_n,
          nachis: previewNachis,
          saldo_k: kSaldo,
          akt: -(rowsDhjTable[0].akt + aktTotal),
          yashovchilar_soni: previewYashovchilar,
          allPaymentsSum: rowsDhjTable[0].allPaymentsSum
        },
        ...rowsDhjTable.slice(1)
      ]);
    } else {
      setRowsPreviewTable(rowsDhjTable);
    }
  }, [
    show,
    rowsDhjTable,
    aktType,
    inhabitantInput,
    aktTotal,
    hisoblandiJadval,
    abonentData?.house?.inhabitantCnt
  ]);

  // Har oy uchun: qaysi qayta hisob davrlariga tushadi (rang) va qancha kishiga qayta hisoblanadi
  const marksByMonth = useMemo(() => {
    const map = new Map<string, { color: string; count?: number; delta?: number }[]>();
    periods.forEach((period, index) => {
      const range = periodMonthRange(period);
      if (!range) return;
      for (let m = range.from; !m.isAfter(range.to, 'month'); m = m.add(1, 'month')) {
        const key = m.format('M.YYYY');
        map.set(key, [
          ...(map.get(key) || []),
          { color: period.color || colors[index % colors.length], count: period.yashovchilar_soni, delta: period.yashovchiDelta }
        ]);
      }
    });
    return map;
  }, [periods]);

  const monthMarks = (davr: string) => {
    const d = davrToMonth(davr);
    return (d && marksByMonth.get(d.format('M.YYYY'))) || [];
  };

  /**
   * Qayta hisobdan keyin oy qanday hisoblanishi (oldindan ko'rish):
   * - ko'p bosqichli: davrdagi mutlaq kishi soni;
   * - kalkulyator (oddiy odam soni, viza, o'lim): har davr ±1 kishi, ustma-ust davrlar qo'shiladi;
   * - GPS: oy hisoblanganining hammasi qaytariladi, kishi soni o'zgarmaydi.
   */
  const previewFor = (row: IRow) => {
    const marks = monthMarks(row.davr);
    const d = davrToMonth(row.davr);
    if (!marks.length || !d) return null;
    const oldCount = Number(row.yashovchilar_soni) || 0;

    if (aktType === 'gps') {
      return { count: oldCount, oldCount, newNachis: 0, diff: Number(row.nachis) || 0 };
    }

    const tariff = hisoblandiJadval.find((r) => r.year === d.year() && r.month === d.month() + 1);
    if (!tariff) return null;
    const absolute = marks.find((m) => m.count !== undefined && m.count !== null);
    const delta = marks.reduce((a, m) => a + (Number(m.delta) || 0), 0);
    if (!absolute && !delta) return null;
    const count = absolute ? Number(absolute.count) : oldCount + delta;
    return { count, oldCount, newNachis: count * tariff.hisoblandi, diff: (oldCount - count) * tariff.hisoblandi };
  };

  if (!abonentData?.accountNumber) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          minHeight: '280px',
          color: 'text.secondary',
          gap: 1.5,
          p: 3
        }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            bgcolor: 'action.hover',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <TableChartOutlined sx={{ fontSize: 32, color: 'text.disabled' }} />
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.secondary' }}>
          {t("DHJ ma'lumotlari mavjud emas")}
        </Typography>
        <Typography variant="caption" color="text.disabled" sx={{ textAlign: 'center' }}>
          {t("DHJ tarixini ko'rish uchun abonent hisob raqamini kiriting")}
        </Typography>
      </Box>
    );
  }

  return (
    <Stack sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Soddalashtirilgan va toza Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, px: 0.5 }}>
        <Box sx={{ minWidth: 0, flex: 1, mr: 1 }}>
          {label && (
            <Typography
              variant="caption"
              sx={{
                color: label.includes('Ikkilamchi') ? 'warning.main' : 'primary.main',
                fontWeight: 700,
                fontSize: '11px',
                display: 'block',
                mb: 0.2
              }}
            >
              {label}
            </Typography>
          )}
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', overflow: 'hidden' }}>
            <Typography
              variant="subtitle2"
              noWrap
              sx={{ fontWeight: 700, maxWidth: { xs: '160px', sm: '240px', md: '300px' } }}
              title={abonentData.fullName}
            >
              {abonentData.fullName || '—'}
            </Typography>
            <Chip
              label={abonentData.accountNumber}
              size="small"
              variant="outlined"
              color={label?.includes('Ikkilamchi') ? 'warning' : 'primary'}
              sx={{ fontWeight: 700, fontSize: '11px', height: 20 }}
            />
            {(isSecondary || label?.includes('Ikkilamchi') ? isGlobalAbonent2 : isGlobalAbonent) && abonentData.companyName && (
              <Chip label={abonentData.companyName} size="small" color="info" sx={{ fontWeight: 700, fontSize: '11px', height: 20 }} />
            )}
            {isBackgroundLoading && (
              <Chip
                icon={<CircularProgress size={11} color="inherit" />}
                label="Fonda yuklanmoqda"
                size="small"
                variant="outlined"
                color="info"
                sx={{ fontWeight: 600, fontSize: '10px', height: 20, '& .MuiChip-icon': { ml: 0.5 } }}
              />
            )}
          </Stack>
        </Box>

        <Tooltip title={show ? t('Asl holatga qaytish') : t("Kiritilgan o'zgarishlar bilan oldindan ko'rish")} arrow>
          <IconButton
            size="small"
            color={show ? 'secondary' : 'primary'}
            onClick={handleClickShow}
            sx={{
              border: '1px solid',
              borderColor: show ? 'secondary.main' : 'divider',
              bgcolor: show ? 'secondary.50' : 'background.paper',
              p: 0.6
            }}
          >
            {show ? <IconEye size={18} /> : <IconEyeClosed size={18} />}
          </IconButton>
        </Tooltip>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGrid
          columns={[
            {
              field: 'id',
              headerName: t('tableHeaders.period'),
              flex: 0.9,
              minWidth: 86,
              renderCell: (params) => {
                const marks = monthMarks(params.row.davr);
                return (
                  <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', gap: 0.75 }}>
                    {/* Qayta hisob davriga tushgan oy chap tomonda davr rangi bilan belgilanadi */}
                    <Box sx={{ display: 'flex', gap: '2px', height: '70%', width: 4 * Math.max(marks.length, 1) }}>
                      {marks.map((m, i) => (
                        <Box key={i} sx={{ width: 4, borderRadius: 1, bgcolor: '#' + m.color }} />
                      ))}
                    </Box>
                    <span>{params.row.davr}</span>
                  </Box>
                );
              }
            },
            { field: 'saldo_n', headerName: t('tableHeaders.nSaldo'), type: 'number', flex: 1, minWidth: 80, valueFormatter: fmt },
            {
              field: 'nachis',
              headerName: t('tableHeaders.nachis'),
              type: 'number',
              flex: 1.2,
              minWidth: 96,
              renderCell: (params) => {
                const preview = previewFor(params.row);
                if (!preview) return fmt(params.row.nachis);
                return (
                  <Tooltip
                    arrow
                    title={`${
                      aktType === 'gps' ? 'Xizmat ko\'rsatilmagan oy' : `${preview.oldCount} kishi o'rniga ${preview.count} kishi`
                    } · qayta hisob: ${preview.diff > 0 ? '+' : ''}${fmt(preview.diff)}`}
                  >
                    <Box sx={{ lineHeight: 1.15, textAlign: 'right' }}>
                      <Box component="span" sx={{ fontWeight: 700, color: preview.diff > 0 ? 'success.main' : preview.diff < 0 ? 'error.main' : 'text.primary' }}>
                        {fmt(preview.newNachis)}
                      </Box>
                      <Box component="span" sx={{ display: 'block', fontSize: '10px', color: 'text.disabled', textDecoration: 'line-through' }}>
                        {fmt(params.row.nachis)}
                      </Box>
                    </Box>
                  </Tooltip>
                );
              }
            },
            { field: 'saldo_k', headerName: t('tableHeaders.kSaldo'), type: 'number', flex: 1, minWidth: 80, valueFormatter: fmt },
            { field: 'akt', headerName: t('tableHeaders.act'), type: 'number', flex: 0.8, minWidth: 64, valueFormatter: fmt },
            { field: 'allPaymentsSum', headerName: t('tableHeaders.income'), type: 'number', flex: 1, minWidth: 80, valueFormatter: fmt },
            {
              field: 'yashovchilar_soni',
              headerName: t('tableHeaders.inhabitantCount'),
              width: 84,
              align: 'center',
              headerAlign: 'center',
              renderCell: (params) => {
                const preview = previewFor(params.row);
                if (!preview || preview.count === preview.oldCount) return params.row.yashovchilar_soni;
                return (
                  <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                    <Box component="span" sx={{ color: 'text.disabled' }}>
                      {preview.oldCount}
                    </Box>
                    {' → '}
                    <Box component="span" sx={{ fontWeight: 700, color: preview.count < preview.oldCount ? 'success.main' : 'error.main' }}>
                      {preview.count}
                    </Box>
                  </Box>
                );
              }
            }
          ]}
          disableColumnFilter
          disableColumnSorting
          disableColumnMenu
          hideFooter
          loading={isDhjLoading && rowsDhjTable.length === 0}
          rows={rowsPreviewTable}
          getRowId={(row) => row.id}
          getRowClassName={(params) => (previewFor(params.row) ? 'recalc-row' : '')}
          sx={{
            width: '100%',
            height: '100%',
            '& .recalc-row': { bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.08 : 0.04) }
          }}
        />
      </Box>
    </Stack>
  );
}

export default DHJTable;
