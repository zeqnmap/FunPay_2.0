import { AccountDialog } from './AccountDialog';

type Props = {
  listing?: { title: string; description?: string };
  status: string;
  setStatus: (status: string) => void;
  onClose: () => void;
  onSave: (status: string) => void;
};

export function ListingEditor({ listing, status, setStatus, onClose, onSave }: Props) {
  return (
    <AccountDialog active={Boolean(listing)} onDismiss={onClose} initialFocus="#listing-status-input" id="listing-dialog" className="profile-dialog" aria-labelledby="listing-dialog-title">
      <form id="listing-form" method="dialog" onSubmit={(event) => { event.preventDefault(); onSave(status); }}>
        <div className="dialog-heading">
          <h2 id="listing-dialog-title">Изменить объявление</h2>
          <button id="close-listing-dialog" onClick={onClose} className="button close-button" type="button" aria-label="Закрыть">×</button>
        </div>
        <p id="listing-dialog-name" className="dialog-listing-name">{listing?.title}</p>
        <p id="listing-dialog-description" className="dialog-listing-description" hidden={!listing?.description}>{listing?.description}</p>
        <label className="form-field">Статус
          <select id="listing-status-input" className="listing-field" name="status" value={status} onChange={(event) => setStatus(event.currentTarget.value)}>
            <option>Черновик</option><option>Активно</option><option>На модерации</option><option>Продано</option>
          </select>
        </label>
        <p className="dialog-note">В демо доступно изменение статуса объявления.</p>
        <div className="dialog-actions">
          <button id="cancel-listing-dialog" onClick={onClose} className="button button-quiet" type="button">Отмена</button>
          <button className="button button-primary" type="submit">Сохранить</button>
        </div>
      </form>
    </AccountDialog>
  );
}
