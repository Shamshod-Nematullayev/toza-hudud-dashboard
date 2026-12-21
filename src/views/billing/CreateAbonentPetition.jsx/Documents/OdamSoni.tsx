import { useMemo } from 'react';
import { lotinga } from 'helpers/lotinKiril';
import { formatName, oylar, raqamlar } from '../PrintSection';
import dayjs, { Dayjs } from 'dayjs';
import { bosqichDavri, IBosqich, IDhjInhabitantSegment, IMahalla } from '../useStore';
import useCustomizationStore from 'store/customizationStore';
import { OdamSoniBlank2026 } from './MahallaBlank2026Variants';
import fullNameToShortName from 'views/tools/fullNameToShortName';
import { AbonentDetails } from 'types/billing';
import { QRSection } from '../DocumentComponents/QRSection';
import { ImzoJoyiRow, ImzolashJoyi } from '../DocumentComponents/ImzolashJoyi';
import { ArizaTitle } from '../DocumentComponents/ArizaTitle';
import { ArizaHeading } from '../DocumentComponents/ArizaHeading';
import { formatParticipantsText } from '../participantResolver';

const cell = { border: '1px solid #000', padding: '4px 8px' } as const;
const nafar = (n: number) => `${n} (${raqamlar[n] ?? n}) nafar`;

function OdamSoni({
  date,
  mahalla,
  mahalla2,
  abonentData,
  aniqlanganYashovchiSoni,
  olderPeriod,
  asoslantiruvchi,
  documentType = 'odam_soni',
  ariza,
  relation,
  relationFullName,
  participants,
  recalculationPeriods,
  dhjSegments,
  useMahalla2026Blank = false,
  showTable
}: {
  date: Date;
  abonentData: AbonentDetails;
  aniqlanganYashovchiSoni: number;
  olderPeriod: Dayjs;
  asoslantiruvchi: string;
  mahalla: IMahalla;
  mahalla2: IMahalla;
  documentType: string;
  ariza: any;
  relation?: string;
  relationFullName?: string;
  participants?: any[];
  /** Tajriba: dalolatnoma sahifasini 2026-yilgi yangi mahalla blankasida chiqarish */
  useMahalla2026Blank?: boolean;
  recalculationPeriods?: any[];
  dhjSegments?: IDhjInhabitantSegment[];
  showTable?: boolean;
}) {
  let { customization, company, user } = useCustomizationStore();
  // Ko'p bosqichli qayta hisob: davrlar va kishi soni ko'rsatiladi, summalar emas
  const bosqichlar: IBosqich[] | undefined = ariza?.bosqichlar?.length ? ariza.bosqichlar : undefined;

  const periods: any[] = useMemo(() => {
    return (recalculationPeriods?.length ? recalculationPeriods : ariza?.recalculationPeriods || []).filter(Boolean);
  }, [recalculationPeriods, ariza?.recalculationPeriods]);

  // Yashovchi kamayishi (chiqib ketganlar) guruhlari
  const departureGroups = useMemo(() => {
    const map = new Map<string, { date: Dayjs; count: number }>();
    periods.forEach((p: any) => {
      if (p.periodType === 'kreditor' || (p.yashovchiDelta && p.yashovchiDelta < 0)) {
        const dt = dayjs(p.startDate);
        if (!dt.isValid()) return;
        const key = dt.format('YYYY-MM-DD');
        const count = Math.abs(p.yashovchiDelta || 1);
        const existing = map.get(key);
        if (existing) {
          existing.count += count;
        } else {
          map.set(key, { date: dt, count });
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => a.date.valueOf() - b.date.valueOf());
  }, [periods]);

  // Bosqichma-bosqich yashovchilar soni (ko'p davrlar yoki DHJ dagi o'zgarishlar uchun)
  const classicStages = useMemo(() => {
    const lastEnd = periods.reduce<Dayjs | null>((max, p) => {
      const d = dayjs(p.endDate || p.to);
      return d.isValid() && (!max || d.isAfter(max)) ? d : max;
    }, null);
    const isUntilToday = !lastEnd || !lastEnd.isValid() || !lastEnd.isBefore(dayjs().startOf('month'));

    // Agar davr o'rtasida DHJ dagi odam soni o'zgargan bo'lsa (masalan 01.2023–06.2024 da 3 kishi, 07.2024 dan 4 kishi)
    if (dhjSegments && dhjSegments.length > 1) {
      return dhjSegments.map((seg, i) => {
        const isLast = i === dhjSegments.length - 1;
        const label =
          isLast && isUntilToday
            ? `${seg.fromLabel} oyidan boshlab bugungi kungacha`
            : seg.fromLabel === seg.toLabel
              ? `${seg.fromLabel} oyi`
              : `${seg.fromLabel} oyidan ${seg.toLabel} oyigacha`;
        return {
          label,
          count: isLast && aniqlanganYashovchiSoni !== undefined ? aniqlanganYashovchiSoni : Number(seg.newCount ?? seg.oldCount)
        };
      });
    }

    const current = Number(abonentData?.house?.inhabitantCnt ?? ariza?.current_prescribed_cnt);
    if (!Number.isFinite(current) || departureGroups.length <= 1) return null;

    const untilLatin = isUntilToday
      ? 'bugungi kungacha'
      : lastEnd.date() === 1
        ? `${lastEnd.year()}-yil ${oylar[lastEnd.month()]} oyigacha`
        : `${lastEnd.year()}-yil «${lastEnd.date()}» ${oylar[lastEnd.month()]}gacha`;

    const stages: { label: string; count: number }[] = [];
    let running = current;
    for (let i = 0; i < departureGroups.length; i++) {
      const g = departureGroups[i];
      running -= g.count;
      const fmtPoint = (d: Dayjs) =>
        d.date() === 1 ? `${d.year()}-yil ${oylar[d.month()]} oyidan` : `${d.year()}-yil «${d.date()}» ${oylar[d.month()]}dan`;

      if (i < departureGroups.length - 1) {
        stages.push({
          label: `${fmtPoint(g.date)} boshlab`,
          count: Math.max(running, 0)
        });
      } else {
        stages.push({
          label: `${fmtPoint(g.date)} boshlab ${untilLatin}`,
          count: aniqlanganYashovchiSoni ?? Math.max(running, 0)
        });
      }
    }
    return stages;
  }, [abonentData, ariza, departureGroups, aniqlanganYashovchiSoni, periods, dhjSegments]);

  // Dinamik mantiqiy o'zgaruvchilar
  const isRelative = !!relation && !!relationFullName;
  const currentApplicant = isRelative ? relationFullName : abonentData?.fullName;
  const relationText = relation ? relation.toLowerCase() : '';

  // Ariza matni - vakillik holatiga qarab o'zgaradi
  const renderArizaText = () => {
    if (isRelative) {
      return `Shuni yozib ma’lum qilamanki, men fuqaro ${abonentData?.fullName}ning ${relationText} — ${relationFullName} bo'laman. Mazkur xonadonga tegishli ${abonentData?.accountNumber} shaxsiy hisob raqami onlayn bazaga noto‘g‘ri hisob-kitob qilingani sababli ushbu dalolatnomani taqdim qilyapman.`;
    }
    return `Shuni yozib ma’lum qilamanki, mening ${abonentData?.accountNumber} hisob raqamim onlayn bazaga noto‘g‘ri hisob-kitob qilingani sababli dalolatnoma taqdim qilyapman.`;
  };
  return (
    <>
      {/* 1-SAHIFA: ARIZA */}
      {customization.documentVariant.includes('ariza') && (
        <div className="page" style={{ fontSize: '16px', textAlign: 'justify', position: 'relative' }}>
          <span style={{ position: 'absolute', top: 0, left: 0, fontWeight: 'bold' }}>{ariza.document_number}</span>
          <ArizaHeading
            abonentData={abonentData}
            participants={participants}
            vakil={relation ? { relation, fullName: relationFullName || '' } : undefined}
          />
          <br />
          <ArizaTitle type="odam soni" />
          <br />
          <p style={{ fontWeight: 'bold', lineHeight: '40px', textIndent: '40px' }}>
            {renderArizaText()} Ushbu dalolatnomam asosida qayta hisob-kitob qilib berishingizni so‘rayman.
          </p>
          <QRSection
            abonentData={{ ...abonentData, fullName: isRelative ? relationFullName : abonentData?.fullName }}
            ariza={ariza}
            date={date}
          />
        </div>
      )}

      {/* 2-SAHIFA: DALOLATNOMA (yangi blanka) */}
      {useMahalla2026Blank && customization.documentVariant.includes('dalolatnoma') && (
        <OdamSoniBlank2026
          date={date}
          ariza={ariza}
          abonentData={abonentData}
          mahalla={mahalla}
          vakil={isRelative ? { relation, fullName: relationFullName } : undefined}
          asoslantiruvchi={asoslantiruvchi}
          participants={participants}
          aniqlanganYashovchiSoni={aniqlanganYashovchiSoni}
          olderPeriod={olderPeriod}
          recalculationPeriods={periods}
          dhjSegments={dhjSegments}
          showTable={showTable}
        />
      )}

      {/* 2-SAHIFA: DALOLATNOMA */}
      {customization.documentVariant.includes('dalolatnoma') && !useMahalla2026Blank && (
        <div className="page" style={{ fontSize: '16px', textAlign: 'justify', position: 'relative' }}>
          <span style={{ position: 'absolute', top: 0, left: 0, fontWeight: 'bold' }}>{ariza.document_number}</span>
          <p style={{ textAlign: 'center', width: '70%', margin: '0 auto' }}>
            <b>
              Abonentlar bo‘yicha o‘zgarishlar to‘g‘risidagi ma’lumotlarga kiritilmagan va ular haqida Sanitar tozalash markaziga taqdim
              etilmagan yangi abonentlar yoki birga istiqomat qiluvchi shaxslar sonini aniqlash
            </b>
          </p>
          <p style={{ textAlign: 'center' }}>
            <b>DALOLATNOMASI</b>
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', lineHeight: '50px' }}>
            <div>
              "{date.getDate()}" {lotinga(oylar[date.getMonth()])} {date.getFullYear()} yil
            </div>
            <div>{mahalla?.company?.locationName}</div>
          </div>

          <p>
            <b>Quyidagi manzil bo‘yicha:</b>
          </p>
          <p>
            Manzil: {abonentData.mahallaName} {abonentData.streetName} {abonentData.house.homeNumber} uy {abonentData.house.homeIndex}{' '}
            xonadon
          </p>
          <p>
            Shaxsiy hisob raqami: <b>{abonentData?.accountNumber}</b>
          </p>
          <p>
            <b>Abonent: {abonentData?.fullName}</b>
          </p>
          {isRelative && (
            <p>
              <b>
                Murojaatchi (Vakil): {relationFullName} ({relation})
              </b>
            </p>
          )}
          {bosqichlar ? (
            <>
              <p>Yashovchilar soni davrlar bo'yicha quyidagicha aniqlandi:</p>
              <table style={{ width: '100%', borderCollapse: 'collapse', margin: '4px 0 12px' }}>
                <thead>
                  <tr>
                    <th style={cell}>Davr</th>
                    <th style={cell}>Istiqomat qilgan shaxslar soni</th>
                  </tr>
                </thead>
                <tbody>
                  {bosqichlar.map((b, i) => (
                    <tr key={i} style={{ fontWeight: b.hozirgacha ? 'bold' : undefined }}>
                      <td style={cell}>{bosqichDavri(b)}</td>
                      <td style={{ ...cell, textAlign: 'center' }}>{nafar(b.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : classicStages && classicStages.length > 1 ? (
            <p>
              Jami {aniqlanganYashovchiSoni} ({raqamlar[aniqlanganYashovchiSoni] || aniqlanganYashovchiSoni}) nafar shaxs amalda birga
              istiqomat qilishi aniqlandi.
            </p>
          ) : departureGroups.length > 1 ? (
            <p>
              Jami {aniqlanganYashovchiSoni} ({raqamlar[aniqlanganYashovchiSoni] || aniqlanganYashovchiSoni}) nafar shaxs amalda birga
              istiqomat qilishi aniqlandi.
            </p>
          ) : (
            <p>
              Jami {aniqlanganYashovchiSoni} ({raqamlar[aniqlanganYashovchiSoni] || aniqlanganYashovchiSoni}) nafar shaxs{' '}
              {departureGroups.length === 1
                ? `${departureGroups[0].date.year()} yilning “${departureGroups[0].date.date()}” ${lotinga(oylar[departureGroups[0].date.month()])} oyidan buyon`
                : `${olderPeriod.year()} yilning “${olderPeriod.date()}” ${lotinga(oylar[olderPeriod.month()])} oyidan buyon`}{' '}
              birga istiqomat qilishi aniqlandi.
            </p>
          )}

          <p style={{ textAlign: 'justify', textIndent: '40px' }}>
            {participants && participants.length > 0
              ? `Biz quyidagi imzo chekuvchilar: ${formatParticipantsText(participants)}lar mazkur dalolatnomani shu haqida tuzdik.`
              : (() => {
                  const isIchki = ariza?.actTypeKey === 'ichki' || customization.mfyRaisiIshtirok === false;
                  if (isIchki) {
                    const managerName = fullNameToShortName(company?.managerName || (company as any)?.manager?.fullName);
                    const staffName = lotinga(
                      fullNameToShortName(ariza?.creatorName || ariza?.creator?.fullName || user?.fullName || company?.billingAdminName)
                    );
                    const parts = [
                      managerName ? `${company?.name || ''} ${company?.locationName || ''} filial rahbari ${managerName}`.trim() : '',
                      `Abonentlar bilan ishlash bo‘limi xodimi ${staffName}`,
                      `Fuqaro ${formatName(isRelative ? relationFullName : abonentData?.fullName)}`
                    ].filter(Boolean);
                    return `Biz quyidagi imzo chekuvchilar: ${parts.join(', ')}lar mazkur dalolatnomani shu haqida tuzdik.`;
                  }
                  return `Fuqoro ${formatName(isRelative ? relationFullName : abonentData?.fullName)}, ${lotinga(mahalla.data.name || '')} MFY raisi ${fullNameToShortName(mahalla?.data?.mfy_rais_name || '')}, ${company.name} ${company.locationName} aholi bo'lim boshlig'i ${lotinga(fullNameToShortName(ariza?.creatorName || ariza?.creator?.fullName || user?.fullName || company?.billingAdminName))}lar mazkur dalolatnomani shu haqida tuzdik.`;
                })()}
          </p>
          <p style={{ textAlign: 'justify', textIndent: '40px' }}>
            Fuqaro {formatName(abonentData.fullName)}ning xonadonida oila a'zolari soni yagona elektron tizimda{' '}
            {abonentData.house.inhabitantCnt} nafar ko'rsatilgan.{' '}
            {bosqichlar ? (
              <>
                O'rganish natijasida{' '}
                {bosqichlar.map((b, i) => (
                  <span key={i} style={{ fontWeight: b.hozirgacha ? 'bold' : undefined }}>
                    {i > 0 && ', '}
                    {bosqichDavri(b)} {nafar(b.count)}
                  </span>
                ))}{' '}
                oila a'zolari istiqomat qilishi aniqlandi.
              </>
            ) : classicStages && classicStages.length > 1 ? (
              <>
                O'rganish natijasida{' '}
                {classicStages.map((st, i) => (
                  <span key={i}>
                    {i > 0 && ', '}
                    <b>{st.label}</b> <b>{st.count}</b> nafar
                  </span>
                ))}{' '}
                oila a'zolari istiqomat qilib kelganligi aniqlandi.
              </>
            ) : classicStages && classicStages.length > 1 ? (
            <p>
              Jami {aniqlanganYashovchiSoni} ({raqamlar[aniqlanganYashovchiSoni] || aniqlanganYashovchiSoni}) nafar shaxs amalda birga
              istiqomat qilishi aniqlandi.
            </p>
          ) : departureGroups.length > 1 ? (
              <>
                O'rganish natijasida xonadondan{' '}
                {departureGroups.map((g, i) => (
                  <span key={i}>
                    {i > 0 && ', '}
                    {g.count} nafar shaxs {g.date.year()} yil «{g.date.date()}» {oylar[g.date.month()]}dan
                  </span>
                ))}{' '}
                chiqib ketganligi sababli, amalda {aniqlanganYashovchiSoni} nafar oila a'zolari istiqomat qilishi aniqlandi.
              </>
            ) : departureGroups.length === 1 ? (
              <>
                O'rganish natijasida {departureGroups[0].date.year()} yil «{departureGroups[0].date.date()}»{' '}
                {oylar[departureGroups[0].date.month()]}dan boshlab {aniqlanganYashovchiSoni} nafar oila a'zolari istiqomat qilishi
                aniqlandi.
              </>
            ) : (
              <>
                O'rganish natijasida {olderPeriod.year()} yil «{olderPeriod.date()}» {oylar[olderPeriod.month()]}dan boshlab{' '}
                {aniqlanganYashovchiSoni} nafar oila a'zolari istiqomat qilishi aniqlandi.
              </>
            )}
          </p>
          {asoslantiruvchi && <p style={{ textAlign: 'justify', textIndent: '40px', fontStyle: 'italic' }}>{asoslantiruvchi}</p>}

          <p>
            Yuqoridagilarga va asoslantiruvchi hujjatlarga muvofiq, hisobga olishning yagona elektron tizimida mazkur abonent to‘g‘risidagi
            ma’lumotlarga tegishli o‘zgartirishlar kiritish hamda to‘lovlarni qayta hisob-kitob qilishni maqsadga muvofiq deb hisoblaymiz.
          </p>

          {/* IMZOLAR BO'LIMI */}
          <ImzolashJoyi
            abonentData={{ ...abonentData, fullName: isRelative ? relationFullName : abonentData?.fullName }}
            mahalla={mahalla}
            documentType={'odam_soni'}
            ariza={ariza}
            participants={participants}
          />
          <div style={{ marginTop: '20px' }}>
            <QRSection ariza={ariza} date={date} />
          </div>
        </div>
      )}
    </>
  );
}

export default OdamSoni;
