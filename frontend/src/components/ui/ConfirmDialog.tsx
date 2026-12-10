import { Dialog } from './Dialog'
export function ConfirmDialog({ title, message, action, onConfirm, onClose }: {title:string;message:string;action:string;onConfirm:()=>void;onClose:()=>void}) {
  return <Dialog label={title} onClose={onClose} className="confirm-dialog"><h2>{title}</h2><p>{message}</p><div><button className="workspace-button secondary" autoFocus onClick={onClose}>Keep editing</button><button className="workspace-button" onClick={onConfirm}>{action}</button></div></Dialog>
}
