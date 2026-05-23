// src/components/ConfirmModal.jsx
import Ic from './Ic';

const ConfirmModal = ({ open, title, message, onConfirm, onCancel, danger = true }) => {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-body" style={{ textAlign:'center',padding:'32px 26px' }}>
          <div className="confirm-icon" style={{ background: danger ? '#fee2e2' : '#e0f7fa' }}>
            <Ic n={danger ? 'alert' : 'info'} s={26} c={danger ? '#dc2626' : '#0dbdc9'}/>
          </div>
          <div style={{ fontFamily:'Inter,sans-serif',fontSize:'1.1rem',fontWeight:800,marginBottom:8 }}>{title}</div>
          <div style={{ color:'var(--s500)',fontSize:'.875rem',marginBottom:24 }}>{message}</div>
          <div style={{ display:'flex',gap:10,justifyContent:'center' }}>
            <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
            <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} style={{ padding:'8px 24px' }} onClick={onConfirm}>
              {danger ? 'Confirm' : 'OK'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
