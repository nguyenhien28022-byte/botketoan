import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bot, LayoutDashboard, Settings, FolderArchive, FileDown, Plus, Eye, EyeOff, Bell, QrCode, Lock, Send } from 'lucide-react';
import './style.css';

const BOT_CODES = Array.from({ length: 10 }, (_, i) => `B${String(i + 1).padStart(2, '0')}`);
const MONEY = new Intl.NumberFormat('vi-VN');

function defaultBots() {
  return BOT_CODES.map((code, i) => ({
    id: i + 1,
    code,
    name: `Bot ${String(i + 1).padStart(2, '0')}`,
    groupName: `Nhóm ${i + 1}`,
    enabled: true,
    token: '',
    usdRate: 25500,
    importRate: 25300,
    exportRate: 25700,
    partnerPercent: 20,
    staffPercent: 15,
    shareholderPercent: 30,
    companyPercent: 35,
    bankName: 'Vietcombank',
    bankAccount: '',
    bankOwner: '',
    vietQrEnabled: true,
    qrImageUrl: '',
    qrNote: '',
    bankLocked: false,
    bankNotice: '',
    telegramChatId: ''
  }));
}

function seedTransactions() {
  return [
    { id: crypto.randomUUID(), botCode: 'B01', groupName: 'Nhóm 1', type: 'nhap', amount: 2000, rate: 25300, note: 'Nhập tiền đối tác', createdAt: '2026-06-14T10:30:00' },
    { id: crypto.randomUUID(), botCode: 'B02', groupName: 'Nhóm 2', type: 'xuat', amount: 1500, rate: 25700, note: 'Xuất tiền khách', createdAt: '2026-06-14T09:15:00' },
    { id: crypto.randomUUID(), botCode: 'B03', groupName: 'Nhóm 3', type: 'chi', amount: 300, rate: 25500, note: 'Chi phí vận hành', createdAt: '2026-06-13T16:45:00' },
    { id: crypto.randomUUID(), botCode: 'B01', groupName: 'Nhóm 1', type: 'thu', amount: 5500, rate: 25500, note: 'Thu dịch vụ', createdAt: '2026-06-13T11:20:00' }
  ];
}

function useStoredState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || initialValue; } catch { return initialValue; }
  });
  const save = (next) => {
    const finalValue = typeof next === 'function' ? next(value) : next;
    setValue(finalValue);
    localStorage.setItem(key, JSON.stringify(finalValue));
  };
  return [value, save];
}

function App() {
  const [page, setPage] = useState('dashboard');
  const [bots, setBots] = useStoredState('ka_bots', defaultBots());
  const [transactions, setTransactions] = useStoredState('ka_transactions', seedTransactions());
  const [selectedBot, setSelectedBot] = useState('ALL');
  const [compact, setCompact] = useState(true);

  const filtered = useMemo(() => selectedBot === 'ALL' ? transactions : transactions.filter(t => t.botCode === selectedBot), [transactions, selectedBot]);
  const report = useMemo(() => buildReport(filtered, bots), [filtered, bots]);

  function addTransaction(data) {
    const bot = bots.find(b => b.code === data.botCode);
    setTransactions([{ id: crypto.randomUUID(), groupName: bot?.groupName || '', createdAt: new Date().toISOString(), ...data }, ...transactions]);
  }

  function updateBot(code, patch) {
    setBots(bots.map(b => b.code === code ? { ...b, ...patch } : b));
  }

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><div className="logo"><Bot size={24}/></div><div><b>KẾ TOÁN BOT</b><span>10 Bot · 10 Nhóm</span></div></div>
      <Nav icon={<LayoutDashboard/>} label="Tổng quan" active={page==='dashboard'} onClick={() => setPage('dashboard')} />
      <Nav icon={<Bot/>} label="Quản lý Bot" active={page==='bots'} onClick={() => setPage('bots')} />
      <Nav icon={<FolderArchive/>} label="Ổ lưu trữ" active={page==='storage'} onClick={() => setPage('storage')} />
      <Nav icon={<Bell/>} label="Thông báo Bank" active={page==='bank'} onClick={() => setPage('bank')} />
      <Nav icon={<FileDown/>} label="Báo cáo" active={page==='reports'} onClick={() => setPage('reports')} />
      <Nav icon={<Settings/>} label="Cấu hình" active={page==='settings'} onClick={() => setPage('settings')} />
      <div className="admin"><div className="avatar">A</div><div><b>Admin</b><span>Quản trị viên</span></div></div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div><h1>{title(page)}</h1><p>Quản lý bot Telegram, thu chi, xuất nhập, lợi nhuận và lưu trữ báo cáo.</p></div>
        <div className="toolbar">
          <select value={selectedBot} onChange={e => setSelectedBot(e.target.value)}>
            <option value="ALL">Tất cả nhóm</option>
            {bots.map(b => <option key={b.code} value={b.code}>{b.code} · {b.groupName}</option>)}
          </select>
          <button className="ghost" onClick={() => setCompact(!compact)}>{compact ? <Eye size={16}/> : <EyeOff size={16}/>} {compact ? 'Mở rộng' : 'Tinh giản'}</button>
          <button onClick={() => exportCSV(filtered, report, selectedBot)}>Xuất CSV</button>
        </div>
      </header>

      {page === 'dashboard' && <Dashboard compact={compact} report={report} transactions={filtered} bots={bots} onAdd={addTransaction} />}
      {page === 'bots' && <Bots bots={bots} updateBot={updateBot} />}
      {page === 'storage' && <Storage bots={bots} transactions={transactions} setSelectedBot={setSelectedBot} setPage={setPage} />}
      {page === 'bank' && <BankNoticePage bots={bots} updateBot={updateBot} />}
      {page === 'reports' && <Reports report={report} bots={bots} selectedBot={selectedBot} />}
      {page === 'settings' && <SettingsPage bots={bots} updateBot={updateBot} />}
    </main>
  </div>;
}

function title(page) { return ({ dashboard:'Trang chủ báo cáo', bots:'Quản lý 10 bot', storage:'Ổ lưu trữ dữ liệu', bank:'Thông báo Bank & QR', reports:'Báo cáo xuất file', settings:'Site quản lý setup' })[page]; }
function Nav({icon,label,active,onClick}) { return <button className={`nav ${active?'active':''}`} onClick={onClick}>{React.cloneElement(icon,{size:20})}<span>{label}</span></button>; }
function vnd(amount, rate = 1) { return `${MONEY.format(Math.round(amount * rate))} đ`; }
function usd(amount) { return `$${MONEY.format(amount)}`; }

function buildReport(transactions, bots) {
  const incomeTypes = ['nhap', 'thu'];
  const expenseTypes = ['xuat', 'chi'];
  const totalIncome = transactions.filter(t => incomeTypes.includes(t.type)).reduce((s,t)=>s+Number(t.amount||0),0);
  const totalExpense = transactions.filter(t => expenseTypes.includes(t.type)).reduce((s,t)=>s+Number(t.amount||0),0);
  const profit = totalIncome - totalExpense;
  const avg = bots[0] || { partnerPercent:20, staffPercent:15, shareholderPercent:30, companyPercent:35 };
  const byGroup = BOT_CODES.map(code => {
    const bot = bots.find(b => b.code === code);
    const items = transactions.filter(t => t.botCode === code);
    const income = items.filter(t => incomeTypes.includes(t.type)).reduce((s,t)=>s+Number(t.amount||0),0);
    const expense = items.filter(t => expenseTypes.includes(t.type)).reduce((s,t)=>s+Number(t.amount||0),0);
    return { code, groupName: bot?.groupName || code, income, expense, profit: income-expense, count: items.length };
  });
  return {
    totalIncome, totalExpense, profit, byGroup,
    partner: profit * avg.partnerPercent / 100,
    staff: profit * avg.staffPercent / 100,
    shareholder: profit * avg.shareholderPercent / 100,
    company: profit * avg.companyPercent / 100
  };
}

function Dashboard({ report, transactions, compact, bots, onAdd }) {
  const latest = [...transactions].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,3);
  return <>
    <section className="cards">
      <Card label="Tổng thu" value={usd(report.totalIncome)} tone="green" />
      <Card label="Tổng chi / xuất" value={usd(report.totalExpense)} tone="red" />
      <Card label="Tổng lợi nhuận" value={usd(report.profit)} tone="blue" />
      {!compact && <Card label="Công ty" value={usd(report.company)} tone="dark" />}
    </section>
    <section className="grid two">
      <div className="panel">
        <h2>1-3 giao dịch xuất nhập gần nhất</h2>
        <table><tbody>{latest.map(t => <tr key={t.id}><td><b>{t.botCode}</b></td><td>{t.groupName}</td><td><Badge type={t.type}/></td><td>{usd(Number(t.amount))}</td><td>{new Date(t.createdAt).toLocaleDateString('vi-VN')}</td></tr>)}</tbody></table>
        <p className="muted">Muốn xem chi tiết: vào menu <b>Ổ lưu trữ</b> và bấm thư mục từng nhóm.</p>
      </div>
      <QuickAdd bots={bots} onAdd={onAdd}/>
    </section>
    {!compact && <GroupTable rows={report.byGroup}/>} 
  </>;
}

function Card({label,value,tone}) { return <div className={`card ${tone}`}><span>{label}</span><strong>{value}</strong></div>; }
function Badge({type}) { return <span className={`badge ${type}`}>{({nhap:'Nhập',xuat:'Xuất',thu:'Thu',chi:'Chi'})[type]}</span>; }

function QuickAdd({ bots, onAdd }) {
  const [form, setForm] = useState({ botCode:'B01', type:'nhap', amount:'', rate:'25300', note:'' });
  return <div className="panel">
    <h2>Nhập nhanh giao dịch</h2>
    <div className="formgrid">
      <select value={form.botCode} onChange={e=>setForm({...form,botCode:e.target.value})}>{bots.map(b=><option key={b.code}>{b.code}</option>)}</select>
      <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="nhap">Nhập</option><option value="xuat">Xuất</option><option value="thu">Thu</option><option value="chi">Chi</option></select>
      <input placeholder="Số tiền $" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/>
      <input placeholder="Tỷ giá" value={form.rate} onChange={e=>setForm({...form,rate:e.target.value})}/>
      <input className="wide" placeholder="Ghi chú" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/>
      <button className="wide" onClick={()=>{ if(!form.amount) return; onAdd({...form, amount:Number(form.amount), rate:Number(form.rate)}); setForm({...form, amount:'', note:''}); }}><Plus size={16}/> Lưu giao dịch</button>
    </div>
  </div>
}

function Bots({ bots, updateBot }) {
  return <div className="panel"><h2>Danh sách bot và mã lệnh</h2><div className="botgrid">{bots.map(b => <div className="botbox" key={b.code}>
    <div><b>{b.code}</b><span>{b.name} · {b.groupName}</span></div><label><input type="checkbox" checked={b.enabled} onChange={e=>updateBot(b.code,{enabled:e.target.checked})}/> ON</label>
    <code>/{b.code}_nhap · /{b.code}_xuat · /{b.code}_baocao · /{b.code}_file</code>
  </div>)}</div></div>;
}

function Storage({ bots, transactions, setSelectedBot, setPage }) {
  const cats = ['Giao dịch xuất nhập','Thu chi','Lợi nhuận nhóm','Báo cáo đối tác','Báo cáo công ty','% nhân viên','% cổ đông','VietQR / Bank','Cấu hình bot','Nhật ký hệ thống'];
  return <div className="storage">{bots.map(b => <div className="folder" key={b.code} onClick={()=>{setSelectedBot(b.code);setPage('reports')}}>
    <FolderArchive size={28}/><b>{b.code} · {b.groupName}</b><span>{transactions.filter(t=>t.botCode===b.code).length} giao dịch</span><small>{cats.slice(0,4).join(' · ')}...</small>
  </div>)}</div>;
}


function BankNoticePage({ bots, updateBot }) {
  const [selectedCodes, setSelectedCodes] = useState(['B01']);
  const [sendStatus, setSendStatus] = useState('');
  const selectedBots = bots.filter(b => selectedCodes.includes(b.code));
  const firstCode = selectedCodes[0] || 'B01';
  const b = bots.find(x => x.code === firstCode) || bots[0];

  function toggleCode(code) {
    setSelectedCodes(prev => prev.includes(code) ? prev.filter(x => x !== code) : [...prev, code]);
  }
  function selectAll() { setSelectedCodes(bots.map(x => x.code)); }
  function clearAll() { setSelectedCodes([]); }
  function copy(text) { navigator.clipboard?.writeText(text); setSendStatus('Đã copy nội dung.'); }

  function buildBankMessage(bot) {
    return `🔔 THÔNG BÁO BANK\n${bot.code} · ${bot.groupName}\nBank: ${bot.bankName || 'Chưa cấu hình'}\nSTK: ${bot.bankAccount || 'Chưa cấu hình'}\nChủ TK: ${bot.bankOwner || 'Chưa cấu hình'}\nTrạng thái: ${bot.bankLocked ? 'BANK ĐANG KHÓA / TẠM NGƯNG' : 'BANK ĐANG HOẠT ĐỘNG'}\nGhi chú: ${bot.bankNotice || 'Vui lòng theo dõi thông báo mới từ quản trị.'}`;
  }
  function buildQrMessage(bot) {
    return `🔁 CẬP NHẬT VIETQR MỚI\n${bot.code} · ${bot.groupName}\nBank: ${bot.bankName || 'Chưa cấu hình'}\nSTK: ${bot.bankAccount || 'Chưa cấu hình'}\nChủ TK: ${bot.bankOwner || 'Chưa cấu hình'}\nQR mới: ${bot.qrImageUrl || 'Chưa có link QR'}\nGhi chú: ${bot.qrNote || 'Vui lòng sử dụng QR mới cho giao dịch tiếp theo.'}`;
  }
  const batchBankText = selectedBots.map(buildBankMessage).join('\n\n--------------------\n\n');
  const batchQrText = selectedBots.map(buildQrMessage).join('\n\n--------------------\n\n');

  async function sendBatch(kind) {
    if (!selectedBots.length) { setSendStatus('Chưa chọn nhóm để gửi.'); return; }
    const payload = selectedBots.map(bot => ({
      botCode: bot.code,
      groupName: bot.groupName,
      chatId: bot.telegramChatId,
      text: kind === 'bank' ? buildBankMessage(bot) : buildQrMessage(bot),
      qrImageUrl: kind === 'qr' ? bot.qrImageUrl : ''
    }));
    try {
      setSendStatus('Đang gửi qua Netlify Function...');
      const res = await fetch('/.netlify/functions/send-telegram', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, messages: payload })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Không gửi được');
      setSendStatus(`Đã gửi ${data.sent || 0}/${payload.length} nhóm. ${data.skipped ? `Bỏ qua ${data.skipped} nhóm thiếu Chat ID.` : ''}`);
    } catch (err) {
      setSendStatus(`Chưa gửi trực tiếp được: ${err.message}. Có thể copy nội dung và gửi thủ công.`);
    }
  }

  return <div className="grid two">
    <div className="panel widepanel">
      <h2><Send size={18}/> Gửi 1 hoặc nhiều nhóm trong một lần bấm</h2>
      <p className="muted">Chọn nhóm cần báo. Nút gửi sẽ gọi Netlify Function, dùng token Telegram lưu ở biến môi trường, không lộ token trên web.</p>
      <div className="multi-actions">
        <button className="ghost" onClick={selectAll}>Chọn tất cả 10 nhóm</button>
        <button className="ghost" onClick={clearAll}>Bỏ chọn</button>
        <span>{selectedCodes.length} nhóm đang chọn</span>
      </div>
      <div className="checkgrid">
        {bots.map(bot => <label key={bot.code} className={selectedCodes.includes(bot.code) ? 'checked' : ''}>
          <input type="checkbox" checked={selectedCodes.includes(bot.code)} onChange={() => toggleCode(bot.code)} />
          <b>{bot.code}</b><span>{bot.groupName}</span>
        </label>)}
      </div>
      <div className="sendbar">
        <button onClick={() => sendBatch('bank')}><Lock size={16}/> Gửi báo Bank cho nhóm đã chọn</button>
        <button onClick={() => sendBatch('qr')}><QrCode size={16}/> Gửi VietQR mới cho nhóm đã chọn</button>
        <button className="ghost" onClick={() => copy(batchBankText)}>Copy báo Bank</button>
        <button className="ghost" onClick={() => copy(batchQrText)}>Copy VietQR</button>
      </div>
      {sendStatus && <div className="statusbox">{sendStatus}</div>}
    </div>

    <div className="panel">
      <h2><Lock size={18}/> Cấu hình bank theo bot</h2>
      <div className="formgrid">
        <label className="wide">Bot đang sửa
          <select value={firstCode} onChange={e=>setSelectedCodes([e.target.value])}>{bots.map(bot=><option key={bot.code}>{bot.code} · {bot.groupName}</option>)}</select>
        </label>
        <label>Trạng thái bank
          <select value={b.bankLocked ? 'locked' : 'active'} onChange={e=>updateBot(firstCode,{bankLocked:e.target.value==='locked'})}>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Bank khóa / tạm ngưng</option>
          </select>
        </label>
        <label>Telegram Chat ID nhóm
          <input value={b.telegramChatId || ''} placeholder="-100xxxxxxxxxx" onChange={e=>updateBot(firstCode,{telegramChatId:e.target.value})}/>
        </label>
        <label>Ngân hàng
          <input value={b.bankName} onChange={e=>updateBot(firstCode,{bankName:e.target.value})}/>
        </label>
        <label>Số tài khoản
          <input value={b.bankAccount} onChange={e=>updateBot(firstCode,{bankAccount:e.target.value})}/>
        </label>
        <label>Tên chủ TK
          <input value={b.bankOwner} onChange={e=>updateBot(firstCode,{bankOwner:e.target.value})}/>
        </label>
        <label className="wide">Nội dung thông báo bank khóa
          <input value={b.bankNotice} placeholder="Ví dụ: Bank đang khóa, ngưng nhận/chuyển tiền" onChange={e=>updateBot(firstCode,{bankNotice:e.target.value})}/>
        </label>
      </div>
      <div className="commandbox notice"><b>Xem trước báo Bank:</b><pre>{buildBankMessage(b)}</pre></div>
    </div>

    <div className="panel">
      <h2><QrCode size={18}/> Cập nhật QR mới</h2>
      <div className="formgrid">
        <label className="wide">Link ảnh QR mới
          <input value={b.qrImageUrl} placeholder="https://.../qr-moi.png" onChange={e=>updateBot(firstCode,{qrImageUrl:e.target.value})}/>
        </label>
        <label className="wide">Ghi chú QR
          <input value={b.qrNote} placeholder="QR mới dùng từ hôm nay" onChange={e=>updateBot(firstCode,{qrNote:e.target.value})}/>
        </label>
      </div>
      <div className="qrpreview">
        {b.qrImageUrl ? <img src={b.qrImageUrl} alt="QR mới"/> : <div>Chưa có QR</div>}
      </div>
      <div className="commandbox notice"><b>Xem trước VietQR:</b><pre>{buildQrMessage(b)}</pre></div>
    </div>
  </div>;
}

function Reports({ report }) {
  return <><section className="cards"><Card label="Đối tác" value={usd(report.partner)} tone="green"/><Card label="Nhân viên" value={usd(report.staff)} tone="blue"/><Card label="Cổ đông" value={usd(report.shareholder)} tone="dark"/><Card label="Công ty" value={usd(report.company)} tone="red"/></section><GroupTable rows={report.byGroup}/></>;
}
function GroupTable({ rows }) { return <div className="panel"><h2>Báo cáo nhóm theo chế độ được chọn</h2><table><thead><tr><th>Mã</th><th>Nhóm</th><th>Thu/Nhập</th><th>Chi/Xuất</th><th>Lợi nhuận</th><th>GD</th></tr></thead><tbody>{rows.map(r=><tr key={r.code}><td>{r.code}</td><td>{r.groupName}</td><td className="pos">{usd(r.income)}</td><td className="neg">{usd(r.expense)}</td><td className={r.profit>=0?'pos':'neg'}>{usd(r.profit)}</td><td>{r.count}</td></tr>)}</tbody></table></div>; }

function SettingsPage({ bots, updateBot }) {
  const [code, setCode] = useState('B01');
  const b = bots.find(x=>x.code===code);
  const fields = [['usdRate','Tỷ giá $'],['importRate','Tỷ giá nhập'],['exportRate','Tỷ giá xuất'],['partnerPercent','% đối tác'],['staffPercent','% nhân viên'],['shareholderPercent','% cổ đông'],['companyPercent','% công ty'],['bankName','Ngân hàng'],['bankAccount','Số tài khoản'],['bankOwner','Tên chủ TK'],['qrImageUrl','Link QR mới'],['qrNote','Ghi chú QR'],['bankNotice','Thông báo bank'],['token','Token Telegram']];
  return <div className="panel"><h2>Cấu hình bot, tỉ giá, VietQR</h2><select value={code} onChange={e=>setCode(e.target.value)}>{bots.map(b=><option key={b.code}>{b.code}</option>)}</select><div className="settingsgrid">{fields.map(([key,label])=><label key={key}>{label}<input value={b[key]} onChange={e=>updateBot(code,{[key]:e.target.value})}/></label>)}</div></div>;
}

function exportCSV(transactions, report, selectedBot) {
  const rows = [['Loai','Bot','Nhom','So tien USD','Ty gia','VND','Ghi chu','Ngay'], ...transactions.map(t=>[t.type,t.botCode,t.groupName,t.amount,t.rate,Math.round(t.amount*t.rate),t.note,t.createdAt])];
  rows.push([],['Tong thu',report.totalIncome],['Tong chi',report.totalExpense],['Loi nhuan',report.profit],['Doi tac',report.partner],['Nhan vien',report.staff],['Co dong',report.shareholder],['Cong ty',report.company]);
  const csv = rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n');
  const blob = new Blob(['\ufeff'+csv], { type:'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=`bao-cao-${selectedBot}-${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url);
}

createRoot(document.getElementById('root')).render(<App />);
