import React from 'react';
import { QRSection } from '../DocumentComponents/QRSection';
import { ArizaHeading } from '../DocumentComponents/ArizaHeading';
import { ArizaTitle } from '../DocumentComponents/ArizaTitle';
import useCustomizationStore from 'store/customizationStore';
import GpsDalolatnoma157 from './GpsDalolatnoma157';

function Gps({
  date,
  mahalla,
  abonentData,
  documentType = 'gps',
  ariza,
  recalculationPeriods,
  muzlatiladi,
  photos,
  asoslantiruvchi,
  gpsReason,
  vakil,
  participants,
  useMahalla2026Blank = false,
  showTable
}: {
  date: Date;
  abonentData: any;
  mahalla: any;
  documentType: string;
  ariza: any;
  recalculationPeriods: any[];
  muzlatiladi?: boolean;
  photos: any[];
  asoslantiruvchi?: string;
  gpsReason?: string;
  vakil?: {
    relation: string;
    fullName: string;
  };
  participants?: any[];
  useMahalla2026Blank?: boolean;
  showTable?: boolean;
}) {
  const { customization } = useCustomizationStore();

  // Vakillik mantiqini aniqlash
  const isRelative = !!vakil?.fullName;
  const relationText = vakil?.relation ? vakil.relation.toLowerCase() : '';
  const currentApplicant = isRelative ? vakil?.fullName : abonentData?.fullName;

  // Dinamik ariza matni
  const renderArizaText = () => {
    if (isRelative) {
      return `Shuni yozib ma’lum qilamanki, men fuqaro ${abonentData?.fullName}ning ${relationText} — ${vakil?.fullName} bo'laman. Mazkur xonadonga tegishli ${abonentData?.accountNumber} shaxsiy hisob raqami onlayn bazaga noto‘g‘ri hisob-kitob qilingani sababli dalolatnoma taqdim qilyapman.`;
    }
    return `Shuni yozib ma’lum qilamanki, mening ${abonentData?.accountNumber} hisob raqamim onlayn bazaga noto‘g‘ri hisob-kitob qilingani sababli dalolatnoma taqdim qilyapman.`;
  };

  return (
    <>
      {/* 1-SAHIFA: ARIZA */}
      {customization.documentVariant.includes('ariza') && (
        <div className="page" style={{ fontSize: '16px', textAlign: 'justify', position: 'relative' }}>
          <span style={{ position: 'absolute', top: 0, left: 0, fontWeight: 'bold' }}>{ariza.document_number}</span>
          <ArizaHeading abonentData={abonentData} participants={participants} vakil={vakil} />
          <br />
          <ArizaTitle type="xizmat ko'rsatilmagan" />
          <p
            style={{
              fontWeight: 'bold',
              lineHeight: '40px',
              textIndent: '40px'
            }}
          >
            {renderArizaText()} Ushbu dalolatnoma asosida qayta hisob-kitob qilib berishingizni so‘rayman.
          </p>
          <QRSection ariza={ariza} date={date} abonentData={{ ...abonentData, fullName: currentApplicant }} />
        </div>
      )}

      {/* 2-SAHIFA: DALOLATNOMA (157-sonli buyruq 3-ilovasi asosidagi blanka) */}
      {customization.documentVariant.includes('dalolatnoma') && (
        <GpsDalolatnoma157
          date={date}
          ariza={ariza}
          abonentData={abonentData}
          mahalla={mahalla}
          documentType={documentType}
          recalculationPeriods={recalculationPeriods}
          muzlatiladi={muzlatiladi ?? ariza?.muzlatiladi}
          asoslantiruvchi={asoslantiruvchi}
          gpsReason={gpsReason || ariza?.gpsReason}
          vakil={vakil}
          participants={participants}
        />
      )}

      {/* 3-SAHIFA: FOTOLAR */}
      {customization.documentVariant.includes('dalolatnoma') && photos && photos.length > 0 && (
        <div className="page" style={{ fontSize: '16px', textAlign: 'justify', position: 'relative' }}>
          <h3>Ilova qilingan fotosuratlar:</h3>
          {photos?.map((photo, index) => (
            <img key={index} src={photo} alt="" width="100%" style={{ marginBottom: '10px' }} />
          ))}
        </div>
      )}
    </>
  );
}

export default Gps;
