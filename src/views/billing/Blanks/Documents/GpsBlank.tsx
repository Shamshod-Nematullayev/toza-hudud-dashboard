import React from 'react';
import { Company } from '..';
import { kirillga } from 'helpers/lotinKiril';
import { formatLocation } from '../../CreateAbonentPetition.jsx/Documents/GpsDalolatnoma157';

function GpsBlank({ company }: { company: Company }) {
  const cyrLocation = company?.locationName ? formatLocation(company.locationName) : '________________';
  const rawCompanyName = company?.name ? kirillga(company.name).replace(/^[«"“]+|[»"”]+$/g, '').trim() : 'Тоза Ҳудуд';

  return (
    <div className="page" style={{ fontSize: '15px', textAlign: 'justify', position: 'relative', lineHeight: 1.4 }}>
      {/* 157-sonli buyruq 3-ilovasi sarlavhasi (Yuqori o'ng burchak) */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', textAlign: 'right', fontSize: '12px', lineHeight: 1.35, marginBottom: '10px' }}>
        <div style={{ maxWidth: '350px' }}>
          <div>Ўзбекистон Республикаси Экология ва атроф-муҳитни</div>
          <div>муҳофаза қилиш давлат қўмитасининг</div>
          <div>2019 йил 27 мартдаги 157-сонли буйруғига</div>
          <div style={{ fontWeight: 'bold' }}>3-илова</div>
        </div>
      </div>

      {/* Dalolatnoma sarlavhasi */}
      <div style={{ textAlign: 'center', margin: '8px 0 12px' }}>
        <div style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase', lineHeight: 1.35, marginBottom: '4px' }}>
          Маиший чиқиндиларни тўплаш ва олиб чиқиб кетиш бўйича хизматлар кўрсатилмаган<br />
          ёки тегишли бўлмаган сифатдаги хизматлар кўрсатилганлиги тўғрисида
        </div>
        <div style={{ fontSize: '18px', fontWeight: 'bold', letterSpacing: 0.5 }}>
          ДАЛОЛАТНОМА
        </div>
      </div>

      {/* Sana va Joy */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', fontSize: '14.5px', fontWeight: 'bold' }}>
        <div>
          20__ йил “____” ___________
        </div>
        <div>
          {cyrLocation}
        </div>
      </div>

      {/* Kirish qismi */}
      <p style={{ textIndent: '40px', textAlign: 'justify', lineHeight: '26px', margin: '0 0 10px' }}>
        Бизлар қуйида имзо чекувчилар, {cyrLocation} ________________________ МФЙдаги ________________________ кўчаси _____ хонадонида истиқомат қилувчи фуқаро ________________________________________________, МФЙ раиси ________________________________, «{rawCompanyName}» ходими ________________________________лар иштирокида мазкур далолатномани шу ҳақида туздик:
      </p>

      {/* Tasdiqlovchi matn */}
      <p style={{ textIndent: '40px', textAlign: 'justify', lineHeight: '26px', margin: '0 0 10px' }}>
        20__ йил ________________________ ойида (даврида), {cyrLocation} ________________________ МФЙдаги ________________________ кўчаси _____ хонадонида истиқомат қилувчи фуқаро ________________________________________________га юқорида келтирилган манзил бўйича тегишли бўлмаган сифатдаги хизматлар кўрсатилганлигини (хизматлар кўрсатилмаганлигини) тасдиқлаймиз ва ягона электрон тизимда қайта ҳисоб-китоб қилишни мақсадга мувофиқ деб ҳисоблаймиз. (GPS маълумоти илова қилинади).
      </p>

      {/* Izoh qismi (bo'sh qatorlar) */}
      <div style={{ margin: '8px 0 12px' }}>
        <p style={{ margin: '0 0 4px', textIndent: 0, lineHeight: '22px' }}>
          <b>Изоҳ:</b> ________________________________________________________________________________________________________
        </p>
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 22 }} />
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 22 }} />
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 22 }} />
        <div style={{ width: '100%', borderBottom: '1px solid #000', height: 22 }} />
      </div>

      {/* Texnik ma'lumotlar bloki */}
      <div style={{ margin: '10px 0 14px', fontSize: '14.5px', lineHeight: 1.9 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 24, rowGap: 4 }}>
          <div>
            Уй кадастри №: _________________________
          </div>
          <div>
            ЖШШИР: ________________________________
          </div>
          <div>
            Электр энергия ҳисоб рақами: _________________________
          </div>
          <div>
            Чиқинди ҳисоб-рақами: _________________________
          </div>
        </div>
      </div>

      {/* Imzolar bo'limi (2 ustun / 2 qator) */}
      <p style={{ margin: '8px 0 6px', fontWeight: 'bold' }}>
        Юқоридагиларни тасдиқлаб имзо чекувчилар:
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 24, rowGap: 10, fontSize: '13.5px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <span style={{ whiteSpace: 'nowrap', paddingTop: 2 }}>МФЙ раиси:</span>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: '100%', borderBottom: '1px solid #000', minHeight: 18 }} />
            <span style={{ fontSize: 11, fontStyle: 'italic', color: '#666', marginTop: 1 }}>(Ф.И.Ш., имзо)</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <span style={{ whiteSpace: 'nowrap', paddingTop: 2 }}>Профилактика инспектори:</span>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: '100%', borderBottom: '1px solid #000', minHeight: 18 }} />
            <span style={{ fontSize: 11, fontStyle: 'italic', color: '#666', marginTop: 1 }}>(Ф.И.Ш., имзо)</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <span style={{ whiteSpace: 'nowrap', paddingTop: 2 }}>Ёшлар етакчиси:</span>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: '100%', borderBottom: '1px solid #000', minHeight: 18 }} />
            <span style={{ fontSize: 11, fontStyle: 'italic', color: '#666', marginTop: 1 }}>(Ф.И.Ш., имзо)</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
          <span style={{ whiteSpace: 'nowrap', paddingTop: 2 }}>«{rawCompanyName}» ходими:</span>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: '100%', borderBottom: '1px solid #000', minHeight: 18 }} />
            <span style={{ fontSize: 11, fontStyle: 'italic', color: '#666', marginTop: 1 }}>(Ф.И.Ш., имзо)</span>
          </div>
        </div>
      </div>

      {/* Abonent imzosi */}
      <div style={{ marginTop: 16, borderBottom: '1px solid #000', minHeight: 32, display: 'flex', alignItems: 'flex-end' }}>
        <span style={{ fontSize: 13, color: '#555', paddingLeft: 4 }}>Фуқаро (абонент) имзоси:</span>
      </div>
      <div style={{ textAlign: 'center', fontSize: 12, fontStyle: 'italic', color: '#666' }}>
        (Абонент (фуқаро) Ф.И.Ш. имзоси ва телефон рақами)
      </div>
    </div>
  );
}

export default GpsBlank;
