// src/components/Toast.jsx
import Ic from './Ic';
export const ToastArea = ({ toasts }) => (
  <div className="toast-area">
    {toasts.map(t => (
      <div key={t.id} className={`toast toast-${t.type}`}>
        <span style={{flexShrink:0}}>
          {t.type==='success' && <Ic n="verified" s={16} c="#16a34a"/>}
          {t.type==='error'   && <Ic n="x" s={16} c="#dc2626"/>}
          {t.type==='info'    && <Ic n="info" s={16} c="#0dbdc9"/>}
        </span>
        {t.msg}
      </div>
    ))}
  </div>
);
