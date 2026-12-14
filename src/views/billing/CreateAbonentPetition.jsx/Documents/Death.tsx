import React from 'react';
import { oylar } from '../PrintSection';
import { IAriza } from 'types/models';
import { IMahalla } from '../useStore';
import { lotinga } from 'helpers/lotinKiril';
import { AbonentDetails } from 'types/billing';
import { QRSection } from '../DocumentComponents/QRSection';
import { ArizaHeading } from '../DocumentComponents/ArizaHeading';
import { ArizaTitle } from '../DocumentComponents/ArizaTitle';
import { ImzolashJoyi } from '../DocumentComponents/ImzolashJoyi';
import useCustomizationStore from 'store/customizationStore';
import { DeathBlank2026 } from './MahallaBlank2026Variants';

function Death({
  ariza,
  abonentData,
  date,
  mahalla,
  asoslantiruvchi,
  participants,
  vakil,
  recalculationPeriods,
  useMahalla2026Blank = false,
  showTable
}: {
  ariza: IAriza;
  abonentData: AbonentDetails;
  date: Date;
  mahalla: IMahalla;
  asoslantiruvchi?: string;
  participants?: any[];
  vakil?: { relation?: string; fullName?: string };
  recalculationPeriods?: any[];
  /** Tajriba: dalolatnoma sahifasini 2026-yilgi yangi mahalla blankasida chiqarish */
  useMahalla2026Blank?: boolean;
  showTable?: boolean;
}) {
  const { customization } = useCustomizationStore();
  const isRelative = Boolean(vakil?.fullName?.trim());
  const relationText = vakil?.relation ? vakil.relation.toLowerCase() : 'vakili';
  const arizaText = isRelative
    ? `Shuni yozib ma’lum qilamanki, men fuqaro ${abonentData?.fullName}ning ${relationText} — ${vakil?.fullName} bo‘laman. Mazkur xonadonga tegishli ${abonentData.accountNumber} hisob raqami bo‘yicha onlayn bazada ma‘lumotlar o‘z vaqtida taqdim etilmaganligi sababli, noto‘g‘ri hisob-kitob qilinganligi uchun o‘lim guvohnoma taqdim qilyapman. Ushbu guvohnoma asosida qayta hisob-kitob qilib, yashovchi soniga o‘zgartirish kiritib berishingizni so‘rayman.`
    : `Shuni yozib ma’lum qilamanki mening ${abonentData.accountNumber} hisob raqamim onlayn bazada ma‘lumotlar o‘z vaqtida taqdim e‘tilmaganligi sababli, noto‘g‘ri hisob-kitob qilinganligi uchun o‘lim guvohnoma taqdim qilyapman. Ushbu guvohnoma asosida qayta hisob-kitob qilib, yashovchi soniga o‘zgartirish kiritib berishingizni so‘rayman.`;

  return (
    <>
      {/* 1-SAHIFA: ARIZA */}
      {customization.documentVariant.includes('ariza') && (
        <div className="page" style={{ fontSize: '16px', textAlign: 'justify', position: 'relative' }}>
          <span style={{ top: 0, left: 0, fontWeight: 'bold' }}>{ariza.document_number}</span>
          <ArizaHeading
            abonentData={abonentData}
            participants={participants}
            vakil={{ fullName: vakil?.fullName || '', relation: vakil?.relation || '' }}
          />
          <br />
          <ArizaTitle type="oʻlim guvohnomasi" />
          <p
            style={{
              fontWeight: 'bold',
              lineHeight: '40px',
              textIndent: '40px'
            }}
          >
            {arizaText}
          </p>

          <QRSection
            ariza={ariza}
            date={date}
            abonentData={{ ...abonentData, fullName: isRelative ? vakil?.fullName || '' : abonentData.fullName }}
          />
        </div>
      )}

      {/* 2-SAHIFA: DALOLATNOMA (yangi blanka) */}
      {useMahalla2026Blank && customization.documentVariant.includes('dalolatnoma') && (
        <DeathBlank2026
          date={date}
          ariza={ariza}
          abonentData={abonentData}
          mahalla={mahalla}
          vakil={vakil}
          asoslantiruvchi={asoslantiruvchi}
          participants={participants}
          recalculationPeriods={recalculationPeriods}
          showTable={showTable}
        />
      )}

      {customization.documentVariant.includes('dalolatnoma') && !useMahalla2026Blank && (
        <div className="page" style={{ fontSize: '16px', textAlign: 'justify', position: 'relative' }}>
          <span style={{ position: 'absolute', top: 0, left: 0, fontWeight: 'bold' }}>{ariza.document_number}</span>
          <p style={{ textAlign: 'center' }}>
            <b>Abonentlar bilan birga istiqomat qiluvchi shaxs(lar) vafot etilganligini aniqlash</b>
          </p>
          <p style={{ textAlign: 'center' }}>
            <b>DALOLATNOMASI</b>
          </p>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              lineHeight: '50px'
            }}
          >
            <div>
              "{date.getDate()}" {lotinga(oylar[date.getMonth()])} {date.getFullYear()} yil
            </div>
            <div>{mahalla?.company?.locationName}</div>
          </div>
          <p>
            <b>Quyidagi manzil bo‘yicha:</b>
          </p>
          <p>MFY nomi: {mahalla.data?.name && lotinga(mahalla?.data?.name)}</p>
          <p>
            Manzil: {abonentData.mahallaName} {abonentData.streetName}
          </p>
          <p>Shaxsiy hisob raqami: {abonentData?.accountNumber}</p>
          <p>
            <b>Abonent: {abonentData?.fullName}</b>
          </p>
          {isRelative && (
            <p>
              <b>
                Murojaatchi (Vakil): {vakil?.fullName} {vakil?.relation ? `(${vakil.relation})` : ''}
              </b>
            </p>
          )}
          <p>
            Abonent xonadonida jami {abonentData.house.inhabitantCnt} kishi ro'yxatga qo'yilgan. Shundan, mazkur dalolatnomaga o'lim
            haqidagi FHDYOning dalolatnoma(lar)ni nusxalari ilova qilingan, shu xonadonda yashovchi bo'lgan shaxsni yashovchilar sonini{' '}
            {ariza.next_prescribed_cnt} kishiga kamaytirish va qayta hisob-kitob qilish maqsadga muvofiq deb hisoblaymiz.
          </p>
          {asoslantiruvchi && <p style={{ textAlign: 'justify', textIndent: '40px', fontStyle: 'italic' }}>{asoslantiruvchi}</p>}
          <ImzolashJoyi
            abonentData={{ ...abonentData, fullName: isRelative ? vakil?.fullName || '' : abonentData?.fullName }}
            mahalla={mahalla}
            documentType={'death'}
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

export default Death;
