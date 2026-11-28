import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { iqd, monthName } from '../../lib/format';

// وصل ورقي قابل للطباعة مع رمز QR للدفع الإلكتروني
export function ReceiptCard({ inv, provider }) {
  const [qr, setQr] = useState('');
  const url = `${location.origin}/i/${inv.code}`;
  useEffect(() => { QRCode.toDataURL(url, { margin: 0, width: 220, color: { dark: '#0b1220', light: '#ffffff' } }).then(setQr); }, [url]);
  return (
    <div className="break-inside-avoid rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-slate-900" style={{ pageBreakInside: 'avoid' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-bold">{provider.name}</p>
          <p className="text-[11px] text-slate-500">{provider.area} · وصل شهر {monthName(inv.period)}</p>
          <div className="mt-2 space-y-0.5 text-[13px]">
            <p>المشترك: <b>{inv.name}</b></p>
            <p>{inv.address}</p>
            <p>{inv.units} {provider.unit_label}</p>
          </div>
          <p className="mt-2 text-xl font-extrabold">{iqd(inv.amount - inv.paid)}</p>
          <p className="text-[10px] text-slate-500">رقم الوصل: <span dir="ltr">{inv.code}</span></p>
        </div>
        <div className="text-center">
          {qr && <img src={qr} alt="QR" className="h-24 w-24" />}
          <p className="mt-1 text-[9px] font-semibold leading-tight">امسح وادفع<br />زين كاش · FIB</p>
        </div>
      </div>
    </div>
  );
}

export function PrintSheet({ invoices, provider }) {
  return (
    <div className="print-only">
      <div className="grid grid-cols-2 gap-3 p-2">
        {invoices.map((i) => <ReceiptCard key={i.id} inv={i} provider={provider} />)}
      </div>
    </div>
  );
}
