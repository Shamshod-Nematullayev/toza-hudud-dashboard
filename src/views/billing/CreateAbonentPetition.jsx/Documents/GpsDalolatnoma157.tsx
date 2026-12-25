import React from 'react';
import dayjs from 'dayjs';
import { QRCodeCanvas } from 'qrcode.react';
import { kirillga } from 'helpers/lotinKiril';
import fullNameToShortName from 'views/tools/fullNameToShortName';
import useCustomizationStore from 'store/customizationStore';
import { oylar } from '../PrintSection';
import { ResolvedParticipant, matchYettilikRole } from '../participantResolver';

export interface GpsDalolatnoma157Props {
  date: Date | string;
  ariza: any;
  abonentData: any;
  mahalla: any;
  documentType?: string;
  recalculationPeriods?: any[];
  muzlatiladi?: boolean;
  asoslantiruvchi?: string;
  gpsReason?: string;
  vakil?: {
    relation: string;
    fullName: string;
  };
  participants?: ResolvedParticipant[];
}

/** Tuman yoki shahar nomida tuman/shahar so'zi bo'lsa ikkinchi marta qo'shmaydi */
export const formatLocation = (loc?: string) => {
  if (!loc) return '';
  const trimmed = loc.trim();
  const c = kirillga(trimmed);
  if (/туман|шаҳар|шахар/i.test(c)) {
    return c;
  }
  return `${c} тумани`;
};

const cyr = (val?: any) => (val ? kirillga(String(val)) : '');
const cyrShort = (val?: any) => (val ? kirillga(fullNameToShortName(String(val))) : '');

const cleanCompanyName = (name?: string) => {
  if (!name) return 'Тоза Ҳудуд';
  return kirillga(name).replace(/^[«"“]+|[»"”]+$/g, '').trim();
};

export default function GpsDalolatnoma157({
  date,
  ariza,
  abonentData,
  mahalla,
  documentType = 'gps',
  recalculationPeriods,
  muzlatiladi,
  asoslantiruvchi,
  gpsReason,
  vakil,
  participants
}: GpsDalolatnoma157Props) {
  const { company, user } = useCustomizationStore();

  const isMuzlatiladi =
    muzlatiladi !== undefined
      ? muzlatiladi === true || (muzlatiladi as unknown) === 'true'
      : ariza?.muzlatiladi === true || ariza?.muzlatiladi === 'true';

  const defaultReasonCyr = 'йўлнинг яроқсизлиги (ёки техник сабаблар) туфайли';
  const effectiveReason = cyr(ariza?.gpsReason || gpsReason || defaultReasonCyr);

  const isRelative = !!vakil?.fullName;
  const currentApplicant = isRelative ? vakil?.fullName : abonentData?.fullName;

  const periods =
    recalculationPeriods && recalculationPeriods.length > 0
      ? recalculationPeriods
      : ariza?.recalculationPeriods && ariza?.recalculationPeriods.length > 0
      ? ariza.recalculationPeriods
      : [];

  let periodText = '';
  if (periods.length === 1) {
    const start = periods[0]?.startDate ? dayjs(periods[0].startDate).format('DD.MM.YYYY') : '';
    const end = periods[0]?.endDate ? dayjs(periods[0].endDate).format('DD.MM.YYYY') : '';
    if (start && end) {
      periodText = `${start} санадан ${end} санасигача бўлган даврда`;
    }
  } else if (periods.length > 1) {
    const list = periods
      .map((p: any) => {
        const f = dayjs(p.startDate || p.from).format('DD.MM.YYYY');
        const t = dayjs(p.endDate || p.to).format('DD.MM.YYYY');
        return `${f} — ${t}`;
      })
      .join(', ');
    periodText = `${list} даврларида`;
  }

  const d = date instanceof Date ? date : new Date(date);
  const day = d.getDate();
  const month = kirillga(oylar[d.getMonth()] || '').toLowerCase();
  const year = d.getFullYear();

  const rawLocation = mahalla?.company?.locationName || company?.locationName || '';
  const formattedLoc = formatLocation(rawLocation);

  const mahallaName = mahalla?.data?.name || abonentData?.mahallaName || '';
  const streetName = abonentData?.streetName || abonentData?.street || '';
  const homeNumber = abonentData?.house?.homeNumber || abonentData?.homeNumber || '';
  const flatNumber = abonentData?.house?.homeIndex || abonentData?.flatNumber || '';

  const mahallaData = mahalla?.data || mahalla;
  const activeParticipants = (participants || []).filter((p) => !p.isExcluded);

  const getRoleName = (ids: string[], fallback?: string) => {
    const p = activeParticipants.find((x) => ids.includes(x.id));
    return p?.name || fallback || '';
  };

  const raisEmployee = (mahallaData?.employees || []).find(
    (emp: any) => emp.fullName?.trim() && matchYettilikRole(emp.position)?.roleKey === 'mahalla_raisi'
  );
  const raisNameFallback = (mahallaData?.mfy_rais_name || '').trim() || raisEmployee?.fullName?.trim() || '';

  const profEmployee = (mahallaData?.employees || []).find(
    (emp: any) => emp.fullName?.trim() && matchYettilikRole(emp.position)?.roleKey === 'profilaktika_inspektori'
  );

  const yoshlarEmployee = (mahallaData?.employees || []).find(
    (emp: any) => emp.fullName?.trim() && matchYettilikRole(emp.position)?.roleKey === 'yoshlar_yetakchisi'
  );

  const staffNameFallback =
    ariza?.creatorName || ariza?.creator?.fullName || user?.fullName || company?.billingAdminName || '';

  const raisName = getRoleName(['mahalla_raisi', 'yettilik_mahalla_raisi'], raisNameFallback);
  const profName = getRoleName(['yettilik_profilaktika_inspektori', 'profilaktika_inspektori'], profEmployee?.fullName);
  const yoshlarName = getRoleName(['yettilik_yoshlar_yetakchisi', 'yoshlar_yetakchisi'], yoshlarEmployee?.fullName);
  const staffName = getRoleName(['billing_staff'], staffNameFallback);
  const gpsOperatorName = mahalla?.company?.gpsOperator?.fullName || '';

  const cleanCompany = cleanCompanyName(company?.name);

  const isExcludedRole = (ids: string[]) =>
    ids.some((id) => (participants || []).some((p) => p.id === id && p.isExcluded));

  // Imzo chekuvchilar: 2 qator (2 ustun) bo'lib chiqadi
  const signers = [
    { id: 'rais', ids: ['mahalla_raisi', 'yettilik_mahalla_raisi'], title: 'МФЙ раиси', name: raisName },
    { id: 'profilaktika', ids: ['yettilik_profilaktika_inspektori', 'profilaktika_inspektori'], title: 'Профилактика инспектори', name: profName },
    { id: 'yoshlar', ids: ['yettilik_yoshlar_yetakchisi', 'yoshlar_yetakchisi'], title: 'Ёшлар етакчиси', name: yoshlarName },
    { id: 'korxona', ids: ['billing_staff'], title: `«${cleanCompany}» ходими`, name: staffName }
  ].filter((r) => !isExcludedRole(r.ids));

  const cadastreNumber =
    abonentData?.house?.cadastralNumber ||
    abonentData?.house?.cadastreNumber ||
    abonentData?.kadastr_number ||
    abonentData?.cadastrNumber ||
    ariza?.cadastreNumber ||
    '';

  const pinfl =
    abonentData?.citizen?.pnfl ||
    abonentData?.pinfl ||
    abonentData?.pinfil ||
    ariza?.pinfl ||
    '';

  const electricityNumber =
    abonentData?.electricityAccountNumber ||
    abonentData?.energy_licshet ||
    abonentData?.hetAccountNumber ||
    abonentData?.accountNumberEtk ||
    ariza?.electricityAccountNumber ||
    '';

  const accountNumber =
    abonentData?.accountNumber ||
    ariza?.accountNumber ||
    '';

  return (
    <div className="page" style={{ fontSize: '14.5px', textAlign: 'justify', position: 'relative', lineHeight: 1.38 }}>
      <span style={{ position: 'absolute', top: 0, left: 0, fontWeight: 'bold' }}>{ariza?.document_number}</span>

      {/* 157-sonli buyruq 3-ilovasi sarlavhasi (Yuqori o'ng burchak) */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', textAlign: 'right', fontSize: '11.5px', lineHeight: 1.3, marginBottom: '8px' }}>
        <div style={{ maxWidth: '350px' }}>
          <div>Ўзбекистон Республикаси Экология ва атроф-муҳитни</div>
          <div>муҳофаза қилиш давлат қўмитасининг</div>
          <div>2019 йил 27 мартдаги 157-сонли буйруғига</div>
          <div style={{ fontWeight: 'bold' }}>3-илова</div>
        </div>
      </div>

      {/* Dalolatnoma sarlavhasi */}
      <div style={{ textAlign: 'center', margin: '6px 0 10px' }}>
        <div style={{ fontSize: '12.5px', fontWeight: 'bold', textTransform: 'uppercase', lineHeight: 1.35, marginBottom: '4px' }}>
          Маиший чиқиндиларни тўплаш ва олиб чиқиб кетиш бўйича хизматлар кўрсатилмаган<br />
          ёки тегишли бўлмаган сифатдаги хизматлар кўрсатилганлиги тўғрисида
        </div>
        <div style={{ fontSize: '17px', fontWeight: 'bold', letterSpacing: 0.5 }}>
          ДАЛОЛАТНОМА
        </div>
      </div>

      {/* Sana va Hudud */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '14px', fontWeight: 'bold' }}>
        <div>
          «{day}» {month} {year} йил
        </div>
        <div>
          {formattedLoc}
        </div>
      </div>

      {/* Kirish qismi */}
      <p style={{ textIndent: '40px', textAlign: 'justify', lineHeight: '24px', margin: '0 0 8px' }}>
        Бизлар қуйида имзо чекувчилар, {formattedLoc} «{cyr(mahallaName)}» МФЙдаги {cyr(streetName)} кўчаси {homeNumber ? `${homeNumber}-уй` : ''} {flatNumber ? `${flatNumber}-хонадонида` : 'хонадонида'} истиқомат қилувчи фуқаро <b>{cyr(currentApplicant)}</b>, «{cyr(mahallaName)}» МФЙ раиси <b>{cyrShort(raisName)}</b>, «{cleanCompany}» ходими <b>{cyrShort(staffName)}</b>{gpsOperatorName && gpsOperatorName !== staffName ? `, GPS кузатув ходими ${cyrShort(gpsOperatorName)}` : ''}лар иштирокида мазкур далолатномани шу ҳақида туздик:
      </p>

      {/* Tasdiqlovchi matn */}
      <p style={{ textIndent: '40px', textAlign: 'justify', lineHeight: '24px', margin: '0 0 8px' }}>
        {periodText ? (
          <>Ҳақиқатдан ҳам абонент хонадонига <b>{periodText}</b> {formattedLoc} «{cyr(mahallaName)}» МФЙдаги {cyr(streetName)} кўчаси {homeNumber ? `${homeNumber}-уй` : ''} {flatNumber ? `${flatNumber}-хонадонида` : 'хонадонида'} истиқомат қилувчи фуқаро <b>{cyr(abonentData?.fullName || '')}</b>га юқорида келтирилган манзил бўйича <b>{effectiveReason}</b> хизматлар кўрсатилмаганлигини (тегишли бўлмаган сифатдаги хизматлар кўрсатилганлигини) тасдиқлаймиз ва ҳисобга олишнинг ягона электрон тизимида қайта ҳисоб-китоб қилишни мақсадга мувофиқ деб ҳисоблаймиз. (GPS маълумоти илова қилинади).</>
        ) : (
          <>{formattedLoc} «{cyr(mahallaName)}» МФЙдаги {cyr(streetName)} кўчаси {homeNumber ? `${homeNumber}-уй` : ''} {flatNumber ? `${flatNumber}-хонадонида` : 'хонадонида'} истиқомат қилувчи фуқаро <b>{cyr(abonentData?.fullName || '')}</b>га юқорида келтирилган манзил бўйича <b>{effectiveReason}</b> хизматлар кўрсатилмаганлигини (тегишли бўлмаган сифатдаги хизматлар кўрсатилганлигини) тасдиқлаймиз ва ҳисобга олишнинг ягона электрон тизимида қайта ҳисоб-китоб қилишни мақсадга мувофиқ деб ҳисоблаймиз. (GPS маълумоти илова қилинади).</>
        )}
        {isMuzlatiladi && <> Ушбу абонентга бугунги кунда ҳам хизмат кўрсатиш имконияти мавжуд эмас.</>}
      </p>

      {/* Izoh qismi (Kompyuterda yozilgan izoh + qo'shimcha yozish uchun 4 qator bo'sh chiziq) */}
      <div style={{ margin: '6px 0 8px' }}>
        <p style={{ margin: '0 0 2px', textIndent: 0, lineHeight: '22px' }}>
          <b>Изоҳ:</b> {asoslantiruvchi ? <span style={{ fontStyle: 'italic' }}>{asoslantiruvchi}</span> : null}
        </p>
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 20 }} />
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 20 }} />
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 20 }} />
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 20 }} />
      </div>

      {/* Texnik ma'lumotlar: Kadastr, JSHSHIR, Elektr, Chiqindi hisob raqamlari */}
      <div style={{ margin: '6px 0 10px', fontSize: '13.5px', lineHeight: 1.75 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 20, rowGap: 2 }}>
          <div>
            Уй кадастри №: <b>{cadastreNumber || '_________________________'}</b>
          </div>
          <div>
            ЖШШИР: <b>{pinfl || '_________________________'}</b>
          </div>
          <div>
            Электр энергия ҳисоб рақами: <b>{electricityNumber || '_________________________'}</b>
          </div>
          <div>
            Чиқинди ҳисоб-рақами: <b>{accountNumber || '_________________________'}</b>
          </div>
        </div>
      </div>

      {/* Imzolar bo'limi: 2 qator (2 ustun) bo'lib joylashgan */}
      <p style={{ margin: '8px 0 6px', fontWeight: 'bold' }}>
        Юқоридагиларни тасдиқлаб имзо чекувчилар:
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 24, rowGap: 8, fontSize: '13px' }}>
        {signers.map((r) => (
          <div key={r.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
            <span style={{ whiteSpace: 'nowrap', paddingTop: 2 }}>{r.title}:</span>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: '100%', borderBottom: '1px solid #000', minHeight: 18 }} />
              {r.name ? (
                <span style={{ fontSize: 11, fontStyle: 'italic', color: '#666', minHeight: 14, marginTop: 1 }}>
                  ({cyrShort(r.name)})
                </span>
              ) : (
                <span style={{ fontSize: 11, minHeight: 14 }} />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Abonent imzosi va QR kod (Odam soni blankasidagidek chekkada, sana takrorlanmagan) */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginTop: 14 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, borderBottom: '1px solid #000', minHeight: 34 }}>
            <span style={{ flex: 1, fontSize: 12, color: '#555', paddingLeft: 4 }}>Имзо:</span>
            <span style={{ fontWeight: 'bold', textAlign: 'right', paddingRight: 4 }}>
              {cyr(currentApplicant)}
              {abonentData?.phone ? `, ${abonentData.phone}` : ''}
            </span>
          </div>
          <div style={{ textAlign: 'center', fontSize: 12, fontStyle: 'italic', color: '#666' }}>
            (Абонент (фуқаро) Ф.И.Ш. имзоси ва телефон рақами)
          </div>
        </div>
        {ariza?._id && (
          <QRCodeCanvas
            value={`ariza_${ariza._id}_${ariza.document_number}`}
            size={96}
            bgColor="#ffffff"
            fgColor="#000000"
            level="Q"
            includeMargin={true}
          />
        )}
      </div>
    </div>
  );
}
