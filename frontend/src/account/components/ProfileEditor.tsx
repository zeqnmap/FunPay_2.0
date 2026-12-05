import { PreviewCanvas } from './PreviewCanvas';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { initials } from '../accountTypes';
import type { Contact, ProfileData } from '../accountTypes';
import { AccountDialog } from './AccountDialog';
import { useImagePreview } from './useImagePreview';

type Props = {
  profile: ProfileData;
  avatar?: ImageData;
  target: 'profile' | Contact | null;
  onClose: () => void;
  onSave: (changes: Partial<ProfileData>, image?: ImageData) => void;
};

export function ProfileEditor({ profile, avatar, target, onClose, onSave }: Props) {
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [value, setValue] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const preview = useImagePreview(192, 192, 'Изображение готово к сохранению.');
  const contact = target === 'profile' ? null : target;

  useLayoutEffect(() => {
    if (!target) return;
    setName(profile.name);
    setHandle(profile.handle);
    setValue(contact ? profile[contact] : '');
    preview.reset(avatar);
    // Start a fresh draft whenever the editor opens.
  }, [target]);

  function dismiss() {
    preview.reset();
    onClose();
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) void preview.load(file);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview.pending) return;
    if (contact) onSave({ [contact]: value.trim() });
    else onSave({ name: name.trim(), handle: handle.trim() }, preview.image);
    dismiss();
  }

  return (
    <AccountDialog active={Boolean(target)} onDismiss={dismiss} initialFocus={contact ? "#contact-input" : "#profile-name-input"} id="profile-dialog" className="profile-dialog" aria-labelledby="dialog-title">
      <form id="profile-form" method="dialog" onSubmit={submit}>
        <div className="dialog-heading">
          <h2 id="dialog-title">{contact ? (contact === "email" ? "Изменить почту" : "Изменить телефон") : "Редактировать профиль"}</h2>
          <button id="close-dialog" onClick={dismiss} className="button close-button" type="button" aria-label="Закрыть" title="Закрыть">×</button>
        </div>
        <fieldset id="profile-fields" hidden={Boolean(contact)} disabled={Boolean(contact)} className="form-fields" aria-label="Данные профиля">
          <label className="form-field">Имя<input id="profile-name-input" name="name" pattern=".*\S.*" value={name} onChange={(event) => setName(event.currentTarget.value)} required maxLength={40} /></label>
          <label className="form-field">Юзернейм<input id="profile-handle-input" name="handle" pattern=".*\S.*" value={handle} onChange={(event) => setHandle(event.currentTarget.value)} required maxLength={40} /></label>
          <div className="profile-avatar-editor" role="group" aria-labelledby="avatar-title">
            <div className="profile-avatar" aria-hidden="true">
              <span id="avatar-preview-initials" data-avatar-initials="" hidden={Boolean(preview.image)}>{initials(profile.name)}</span>
              {preview.image && <PreviewCanvas id="avatar-preview" className="account-avatar-image" image={preview.image} width={192} height={192} />}
            </div>
            <div className="profile-avatar-controls">
              <p id="avatar-title">Аватар</p>
              <div className="profile-avatar-actions">
                <button id="avatar-choose" ref={choose} onClick={() => fileInput.current?.click()} className="button button-small button-quiet" type="button" aria-describedby="avatar-hint">Выбрать изображение</button>
                <button id="avatar-remove" className="button button-small button-quiet" type="button" hidden={!preview.image} onClick={() => { preview.reset(undefined, "Изображение будет удалено после сохранения."); choose.current?.focus(); }}>Удалить изображение</button>
              </div>
              <input id="avatar-file" ref={fileInput} onChange={chooseFile} type="file" accept="image/jpeg,image/png,image/webp" hidden />
              <p id="avatar-hint">JPG, PNG или WebP до 5 МБ</p>
              <p id="avatar-status" className="feedback" role="status">{preview.message}</p>
            </div>
          </div>
        </fieldset>
        <label id="contact-field" className="form-field" hidden={!contact}>
          <span id="contact-label">{contact === "email" ? "Новая почта" : "Новый телефон"}</span>
          <input id="contact-input" name="contact" maxLength={80} type={contact === "email" ? "email" : "tel"} disabled={!contact} value={value} onChange={(event) => setValue(event.currentTarget.value)} />
        </label>
        <p id="dialog-note" className="dialog-note" hidden={!contact}>Новое значение действует до обновления страницы.</p>
        <div className="dialog-actions">
          <button id="cancel-dialog" onClick={dismiss} className="button button-quiet" type="button">Отмена</button>
          <button className="button button-primary" type="submit" disabled={preview.pending}>Сохранить</button>
        </div>
      </form>
    </AccountDialog>
  );
}
