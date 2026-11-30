import { Button, Checkbox, Dialog, DialogActions, DialogContent, InputLabel, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { kirillga, lotinga } from 'helpers/lotinKiril';
import React, { useRef, useState, useEffect } from 'react';
import fullNameToShortName from 'views/tools/fullNameToShortName';
import odamSoniXatlovStore from './odamSoniXatlovStore';
import { useReactToPrint } from 'react-to-print';
import { QRCodeCanvas } from 'qrcode.react';
import { reactToPrintDefaultOptions } from 'store/constant';
import useCustomizationStore from 'store/customizationStore';
import { getMahallaById } from 'services/getMahallaById';
import { matchYettilikRole } from 'views/billing/CreateAbonentPetition.jsx/participantResolver';
import { formatLocation } from 'views/billing/CreateAbonentPetition.jsx/Documents/GpsDalolatnoma157';
import { IMahalla } from 'types/billing';

const oylarKirill = ['январ', 'феврал', 'март', 'апрел', 'май', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];

const raqamlarKirill: Record<number, string> = {
  0: 'ноль',
  1: 'бир',
  2: 'икки',
  3: 'уч',
  4: 'тўрт',
  5: 'беш',
  6: 'олти',
  7: 'етти',
  8: 'саккиз',
  9: 'тўққиз',
  10: 'ўн',
  11: 'ўн бир',
  12: 'ўн икки',
  13: 'ўн уч',
  14: 'ўн тўрт',
  15: 'ўн беш',
  16: 'ўн олти',
  17: 'ўн етти',
  18: 'ўн саккиз',
  19: 'ўн тўққиз',
  20: 'йигирма'
};

function stringToName(str: string) {
  const parts = str.split(' ');
  let name = ``;
  parts.forEach((part) => {
    part = part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    name += part + ' ';
  });
  return name.trim();
}

const cyr = (val?: any) => (val ? kirillga(String(val)) : '');
const cyrShort = (val?: any) => (val ? kirillga(fullNameToShortName(String(val))) : '');

const cleanCompanyName = (name?: string) => {
  if (!name) return 'Тоза Ҳудуд';
  return kirillga(name)
    .replace(/^[«"“]+|[»"”]+$/g, '')
    .trim();
};

function PrintSection() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [mfyRaisi, setMfyRaisi] = useState(true);
  const { dalolatnoma, ui, setPrintModal } = odamSoniXatlovStore();
  const { mahalla } = dalolatnoma;
  const [mahallaDetails, setMahallaDetails] = useState<IMahalla | null>(null);

  const printComponentRef = useRef(null);
  const printFunction = useReactToPrint({
    ...reactToPrintDefaultOptions,
    documentTitle: (mahalla?.name || 'mahalla') + ' xatlov reestri',
    contentRef: printComponentRef
  });
  const { company } = useCustomizationStore();
  const date = new Date();

  useEffect(() => {
    if (mahalla?.id && (!mahalla.employees || mahalla.employees.length === 0)) {
      getMahallaById(String(mahalla.id))
        .then((res) => {
          if (res?.data) {
            setMahallaDetails(res.data);
          }
        })
        .catch((err) => {
          console.error('Mahalla xodimlarini yuklashda xatolik:', err);
        });
    }
  }, [mahalla?.id, mahalla?.employees]);

  const currentMahalla = mahallaDetails || mahalla;
  const employees = currentMahalla?.employees || [];

  const findEmployee = (roleKey: string, fallbackKeywords: string[]) => {
    const matchedEmp = employees.find((emp: any) => {
      if (!emp?.fullName?.trim() || !emp?.position?.trim()) return false;
      const matched = matchYettilikRole(emp.position);
      if (matched && matched.roleKey === roleKey) return true;
      const pos = emp.position.toLowerCase();
      return fallbackKeywords.some((kw) => pos.includes(kw));
    });
    return matchedEmp?.fullName?.trim() || '';
  };

  const hokimYordamchisiName = findEmployee('hokim_yordamchisi', ['hokim', 'xokim', 'yordamchi']);
  const yoshlarYetakchisiName = findEmployee('yoshlar_yetakchisi', ['yoshlar', 'yetakchi']);
  const profilaktikaInspektoriName = findEmployee('profilaktika_inspektori', ['profilaktika', 'uchastkavoy', 'inspektor']);

  const nazoratchiName =
    currentMahalla?.biriktirilganNazoratchi?.inspector_name?.trim() ||
    (currentMahalla as any)?.biriktirilganNazoratchi?.name?.trim() ||
    findEmployee('aholi_nazoratchisi', ['nazoratchi', 'aholi nazoratchisi']) ||
    '';

  const cleanLoc = formatLocation(company?.locationName);
  const cleanCompany = cleanCompanyName(company?.name);
  const oyKirill = oylarKirill[date.getMonth()];

  return (
    <Dialog
      open={ui.isPrintModalOpen}
      fullScreen={isMobile}
      maxWidth="md"
      fullWidth
      sx={{
        '& .MuiDialog-paper': {
          width: { xs: '100%', sm: '90%' },
          maxWidth: '900px'
        }
      }}
    >
      <DialogContent>
        <div ref={printComponentRef}>
          <div className="page" style={{ fontSize: '14.5px', textAlign: 'justify', position: 'relative', lineHeight: 1.38 }}>
            {dalolatnoma?.documentNumber ? (
              <span style={{ position: 'absolute', top: 0, left: 0, fontWeight: 'bold', fontSize: '13px' }}>
                № {dalolatnoma.documentNumber}
              </span>
            ) : null}

            {/* 157-sonli buyruq 7-ilovasi sarlavhasi (Yuqori o'ng burchak) */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                textAlign: 'right',
                fontSize: '11.5px',
                lineHeight: 1.3,
                marginBottom: '8px'
              }}
            >
              <div style={{ maxWidth: '380px' }}>
                <div>Ўзбекистон Республикаси Экология ва атроф-муҳитни</div>
                <div>муҳофаза қилиш давлат қўмитасининг</div>
                <div>2019 йил 27 мартдаги 157-сонли буйруғига</div>
                <div style={{ fontWeight: 'bold' }}>7-илова</div>
              </div>
            </div>

            {/* Dalolatnoma / Reestr sarlavhasi */}
            <div style={{ textAlign: 'center', margin: '4px 0 10px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 'bold', textTransform: 'uppercase', lineHeight: 1.35, marginBottom: '4px' }}>
                {cleanLoc ? `${cleanLoc} ` : ''}«{cyr(currentMahalla?.name)}» МФЙ бўйича абонентлар билан бирга истиқомат қилувчи қўшимча
                шахслар сони аниқланганлиги сабабли қайта ҳисоб-китоб қилинган тўловлар (хатлов)
              </div>
              <div style={{ fontSize: '17px', fontWeight: 'bold', letterSpacing: 0.5 }}>РЕЕСТРИ (ДАЛОЛАТНОМАСИ)</div>
            </div>

            {/* Sana va Joy */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
                fontSize: '13.5px',
                fontWeight: 'bold'
              }}
            >
              <div>
                «{date.getDate()}» {oyKirill} {date.getFullYear()} йил
              </div>
              <div>
                {cleanLoc} «{cyr(currentMahalla?.name)}» МФЙ
              </div>
            </div>

            {/* Kirish matni */}
            <p style={{ textIndent: '30px', textAlign: 'justify', lineHeight: '22px', margin: '0 0 10px', fontSize: '13.5px' }}>
              Бизлар қуйида имзо чекувчилар, {cleanLoc} «{cyr(currentMahalla?.name)}» МФЙ раиси{' '}
              <b>{cyrShort(currentMahalla?.mfy_rais_name) || '________________'}</b>, Аҳоли назоратчиси{' '}
              <b>{cyrShort(nazoratchiName) || '________________'}</b>, Ёшлар етакчиси{' '}
              <b>{cyrShort(yoshlarYetakchisiName) || '________________'}</b>, Профилактика инспектори{' '}
              <b>{cyrShort(profilaktikaInspektoriName) || '________________'}</b>, Ҳоким ёрдамчиси{' '}
              <b>{cyrShort(hokimYordamchisiName) || '________________'}</b> ҳамда «{cleanCompany}» ходимилар иштирокида мазкур далолатномани
              шу ҳақида туздикки, «{cyr(currentMahalla?.name)}» МФЙ ҳудудида ўтказилган хатлов натижасида қуйидаги абонентлар бўйича бирга
              истиқомат қилувчи шахслар сони ўзгарганлиги (қўшимча шахслар) аниқланди:
            </p>

            {/* 7-ilova andozasidagi jadval */}
            <table
              style={{
                border: '1px solid #000',
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '12px',
                textAlign: 'center',
                margin: '8px 0 4px'
              }}
            >
              <thead>
                <tr style={{ background: '#f5f5f5' }}>
                  <th style={{ border: '1px solid #000', padding: '4px 3px', width: '4%' }}>№</th>
                  <th style={{ border: '1px solid #000', padding: '4px 4px', width: '13%' }}>Шахсий ҳисоб рақами</th>
                  <th style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'left', width: '28%' }}>Абонент Ф.И.Ш.</th>
                  <th style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'left', width: '21%' }}>Манзили (кўча, уй)</th>
                  <th style={{ border: '1px solid #000', padding: '4px 3px', width: '8%' }}>Аввалги сони</th>
                  <th style={{ border: '1px solid #000', padding: '4px 3px', width: '8%' }}>Қўшилган сони</th>
                  <th style={{ border: '1px solid #000', padding: '4px 4px', width: '10%' }}>Жами сони</th>
                  <th style={{ border: '1px solid #000', padding: '4px 4px', width: '12%' }}>Сабаби*</th>
                </tr>
              </thead>
              <tbody>
                {dalolatnoma.rows?.map((row: any, index: number) => {
                  const currentCnt =
                    row.currentInhabitantCount !== undefined && row.currentInhabitantCount !== null
                      ? Number(row.currentInhabitantCount)
                      : undefined;
                  const newCnt = Number(row.YASHOVCHILAR);

                  let addedCnt: React.ReactNode = '—';
                  if (currentCnt !== undefined && !isNaN(currentCnt)) {
                    const diff = newCnt - currentCnt;
                    addedCnt = diff > 0 ? `+${diff}` : diff;
                  } else {
                    addedCnt = `+${newCnt}`;
                  }

                  const street = row.streetName || row.street || '';
                  const home = row.homeNumber || row.home || '';
                  const flat = row.homeIndex || row.flatNumber || '';
                  let address = '';
                  if (street) {
                    address = cyr(street) + (home ? ` ${home}-уй` : '') + (flat ? ` ${flat}-хонадон` : '');
                  } else {
                    address = cyr(row.mahallaName || currentMahalla?.name || '');
                  }

                  return (
                    <tr key={index}>
                      <td style={{ border: '1px solid #000', padding: '3px 2px' }}>{index + 1}</td>
                      <td style={{ border: '1px solid #000', padding: '3px 4px', fontWeight: 'bold' }}>{row.accountNumber || row.KOD}</td>
                      <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'left', fontWeight: 'bold' }}>
                        {cyr(stringToName(row.fio || ''))}
                      </td>
                      <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'left', fontSize: '11px' }}>{address}</td>
                      <td style={{ border: '1px solid #000', padding: '3px 2px' }}>{currentCnt !== undefined ? currentCnt : '—'}</td>
                      <td style={{ border: '1px solid #000', padding: '3px 2px', fontWeight: 'bold', color: '#1b5e20' }}>{addedCnt}</td>
                      <td style={{ border: '1px solid #000', padding: '3px 2px', fontWeight: 'bold' }}>
                        {newCnt} {raqamlarKirill[newCnt] ? `(${raqamlarKirill[newCnt]})` : ''}
                      </td>
                      <td style={{ border: '1px solid #000', padding: '3px 4px', textAlign: 'left', fontSize: '10.5px' }}>
                        {cyr(row.reason || row.sababi || 'Хатлов натижасида')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* 7-ilova izohi */}
            <p style={{ margin: '4px 0 14px', fontSize: '11px', fontStyle: 'italic', lineHeight: 1.35, color: '#333' }}>
              * Туғилганлик гувоҳномаси, кўчиб келиш ва бошқа сабаблар кўрсатилиши лозим ҳамда тасдиқловчи ҳужжатлар илова этилиши шарт
              (туғилганлик гувоҳномаси, доимий ёки вақтинча рўйхатдан ўтганлик тўғрисида маълумотнома, МФЙ ва соҳавий хизматлар билан
              тузилган далолатнома ва ҳ.к.).
            </p>

            {/* Imzolar bo'limi (O'z holicha saqlangan) */}
            <p style={{ marginTop: '16px', marginBottom: '10px', fontWeight: 'bold' }}>Ушбу далолатномани тўғри деб имзо чекувчилар:</p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', flexDirection: 'column', alignItems: 'center', marginTop: '16px' }}>
                <QRCodeCanvas
                  value={`XatlovOdamSoni_${dalolatnoma._id}_${dalolatnoma.documentNumber}`}
                  size={130}
                  bgColor={'#ffffff'}
                  fgColor={'#000000'}
                  level={'Q'}
                  includeMargin={true}
                />
                <p style={{ margin: '4px 0 0 0', fontWeight: 600 }}>{dalolatnoma?.documentNumber}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {mfyRaisi && (
                  <ImzoJoyiRow
                    label={(currentMahalla?.name ? cyr(currentMahalla.name) : '') + ' МФЙ раиси:'}
                    name={currentMahalla?.mfy_rais_name || ''}
                  />
                )}
                <ImzoJoyiRow label="Ҳоким ёрдамчиси:" name={hokimYordamchisiName} />
                <ImzoJoyiRow label="Ёшлар етакчиси:" name={yoshlarYetakchisiName} />
                <ImzoJoyiRow label="Профилактика инспектори:" name={profilaktikaInspektoriName} />
                <ImzoJoyiRow label="Аҳоли назоратчиси:" name={nazoratchiName} />
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
      <DialogContent
        style={{
          flexShrink: 0
        }}
      >
        <DialogActions>
          <InputLabel id="raisi">
            {' '}
            <Checkbox checked={mfyRaisi} onChange={(e) => setMfyRaisi(e.target.checked)} /> MFY raisi
          </InputLabel>
          <Button variant="outlined" color="primary" onClick={() => setPrintModal(false)}>
            Chiqish
          </Button>
          <Button variant="contained" color="primary" onClick={() => printFunction()}>
            Chop etish
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}

const ImzoJoyiRow = ({ label, placeholder = '___________', name }: { label: string; placeholder?: string; name: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ width: 300, fontWeight: 500 }}>{label}</div>
    <div style={{ letterSpacing: '2px' }}>{placeholder}</div>
    <div style={{ width: 200, textAlign: 'right' }}>{cyrShort(name) || (name ? cyr(name) : '________________')}</div>
  </div>
);

export default PrintSection;
