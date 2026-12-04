import { useState, type SubmitEvent } from 'react';
import { useSession } from '@/contexts/AuthContext';
import type { UpdateUserProfile, UserProfile } from '@/services/profile/ProfileService';
import InputField from '@/components/common/InputField';
import DateInputField from '@/components/common/DateInputField';
import Button from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { SuccessModal } from '@/components/common/Modal/SuccessModal';
import { RoleBadge } from '@/components/common/RoleBadge/RoleBadge';
import Toast from '@/components/common/Toast';
import { Avatar } from '@/components/common/Avatar';
import { ImageUploader } from '@/components/common/ImageUploader';
import styles from './ProfilePage.module.css';

type Notice = { message: string; variant: 'info' | 'error' };

function toForm(profile: UserProfile): UpdateUserProfile {
  return {
    firstName: profile.firstName,
    paternalLastName: profile.paternalLastName,
    maternalLastName: profile.maternalLastName ?? '',
    birthDate: profile.birthDate.slice(0, 10),
    phoneNumber: profile.phoneNumber ?? '',
    locality: profile.locality ?? '',
    biography: profile.biography ?? '',
  };
}

function validate(form: UpdateUserProfile): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [name, label] of [
    ['firstName', 'El nombre'],
    ['paternalLastName', 'El apellido paterno'],
  ] as const) {
    if (!form[name].trim()) {
      errors[name] = `${label} es obligatorio.`;
    }
  }
  for (const [name, label, max] of [
    ['firstName', 'El nombre', 100],
    ['paternalLastName', 'El apellido paterno', 100],
    ['maternalLastName', 'El apellido materno', 100],
    ['phoneNumber', 'El teléfono', 20],
    ['locality', 'La localidad', 100],
  ] as const) {
    if ((form[name] ?? '').trim().length > max) {
      errors[name] = `${label} no puede exceder ${max} caracteres.`;
    }
  }
  const date = form.birthDate;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date ||
    parsed.getTime() > Date.now()
  ) {
    errors.birthDate = 'Ingresa una fecha de nacimiento válida que no sea futura.';
  }
  return errors;
}

function ProfileForm({
  profile,
}: Readonly<{ profile: UserProfile }>) {
  const { session, profileService, refreshProfile } = useSession();
  const [editing, setEditing] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [notice, notify] = useState<Notice | null>(null);
  const [form, setForm] = useState<UpdateUserProfile>(() => toForm(profile));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const update = (name: keyof UpdateUserProfile, value: string) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
  };

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || uploading || !profileService) {
      return;
    }
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      return;
    }
    setSaving(true);
    try {
      await profileService.updateProfile({
        firstName: form.firstName.trim(),
        paternalLastName: form.paternalLastName.trim(),
        maternalLastName: form.maternalLastName?.trim() || null,
        birthDate: `${form.birthDate}T00:00:00.000Z`,
        phoneNumber: form.phoneNumber?.trim() || null,
        locality: form.locality?.trim() || null,
        biography: form.biography?.trim() || null,
      });
      await refreshProfile();
      setEditing(false);
      notify({ message: 'Tu perfil ha sido actualizado.', variant: 'info' });
    } catch {
      notify({
        message:
          'No se pudo completar la actualización o recargar el perfil. Consulta los datos antes de reintentar.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const upload = async () => {
    if (!file || uploading || saving || !profileService) {
      return;
    }
    setUploading(true);
    try {
      // Validate again in case a caller bypasses the uploader's selection checks.
      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      ) {
        notify({
          message: 'Selecciona una imagen JPG, PNG o WebP de máximo 5 MiB.',
          variant: 'error',
        });
        return;
      }
      const url = await profileService.uploadImage(file);
      await profileService.updatePicture(url);
      setFile(null);
      await refreshProfile();
      setPhotoOpen(false);
      notify({ message: 'Fotografía actualizada correctamente.', variant: 'info' });
    } catch {
      notify({
        message:
          'No se pudo completar la carga o asociación de la foto. La fotografía anterior permanece visible.',
        variant: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const closePhoto = () => {
    setFile(null);
    notify(null);
    setPhotoOpen(false);
  };
  const avatar = (
    <button type="button" className={styles.avatar} aria-label="Cambiar fotografía"
      disabled={saving || uploading} onClick={() => { notify(null); setPhotoOpen(true); }}>
      <Avatar key={profile.profilePictureUrl} src={profile.profilePictureUrl} altName={profile.firstName} size={96} />
      <RoleBadge roleId={session?.roleId} />
    </button>
  );
  const error = notice?.variant === 'error' && (
    <Toast message={notice.message} variant="error" onClose={() => notify(null)} />
  );

  return (
    <>
      <header className={styles.header}>
        <div>
          <h1>{[profile.firstName, profile.paternalLastName, profile.maternalLastName].filter(Boolean).join(' ')}</h1>
          <Button onClick={() => {
            setForm(toForm(profile));
            setErrors({});
            notify(null);
            setEditing(true);
          }}>Editar perfil</Button>
        </div>
        {avatar}
      </header>
      <section className={styles.card} aria-label="Datos personales">
        <h2>Biografía</h2><p>{profile.biography || 'Sin biografía'}</p>
        <dl className={styles.details}>
          <div><dt>Localidad</dt><dd>{profile.locality || 'Sin registrar'}</dd></div>
          <div><dt>Teléfono</dt><dd>{profile.phoneNumber || 'Sin registrar'}</dd></div>
        </dl>
      </section>
      <Modal isOpen={photoOpen} title="Cambiar fotografía" onClose={uploading ? undefined : closePhoto}>
        {error}
        <ImageUploader
          file={file}
          onChange={setFile}
          showErrorToast={(message) => notify({ message, variant: 'error' })}
        />
        <div className={styles.photoActions}>
          <Button variant="outline" disabled={uploading} onClick={closePhoto}>
            Cancelar
          </Button>
          <Button
            variant="terracotta"
            onClick={() => void upload()}
            disabled={!file || saving}
            isLoading={uploading}
          >
            Guardar fotografía
          </Button>
        </div>
      </Modal>

      <Modal isOpen={editing} title="Edición de perfil" onClose={saving ? undefined : () => setEditing(false)}>
        {!photoOpen && error}
        <form onSubmit={(event) => void save(event)} noValidate className={styles.form}>
          <div className={styles.editAvatar}>{avatar}</div>
          <InputField
            label="Nombre *"
            value={form.firstName}
            maxLength={101}
            onChange={(event) => update('firstName', event.target.value)}
            errorMessage={errors.firstName}
          />
          <InputField
            label="Apellido paterno *"
            value={form.paternalLastName}
            maxLength={101}
            onChange={(event) => update('paternalLastName', event.target.value)}
            errorMessage={errors.paternalLastName}
          />
          <InputField
            label="Apellido materno"
            value={form.maternalLastName ?? ''}
            maxLength={101}
            onChange={(event) => update('maternalLastName', event.target.value)}
            errorMessage={errors.maternalLastName}
          />
          <DateInputField
            label="Fecha de nacimiento *"
            value={form.birthDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(event) => update('birthDate', event.target.value)}
            errorMessage={errors.birthDate}
          />
          <InputField
            label="Teléfono"
            value={form.phoneNumber ?? ''}
            maxLength={21}
            onChange={(event) => update('phoneNumber', event.target.value)}
            errorMessage={errors.phoneNumber}
          />
          <InputField
            label="Localidad"
            value={form.locality ?? ''}
            maxLength={101}
            onChange={(event) => update('locality', event.target.value)}
            errorMessage={errors.locality}
          />
          <label className={styles.field}>
            <span>Biografía</span>
            <textarea
              value={form.biography ?? ''}
              onChange={(event) => update('biography', event.target.value)}
              rows={4}
            />
          </label>
          <div className={styles.fullRow}>
            <Button variant="outline" disabled={saving || uploading} onClick={() => setEditing(false)}>Cancelar</Button>
            <Button type="submit" variant="terracotta" disabled={uploading} isLoading={saving}>
              Guardar cambios
            </Button>
          </div>
        </form>
      </Modal>
      <SuccessModal isOpen={notice?.variant === 'info'} title={notice?.message} onClose={() => notify(null)}>
        <Button onClick={() => notify(null)}>Aceptar</Button>
      </SuccessModal>

      <section className={styles.card} aria-labelledby="account-heading">
        <h2 id="account-heading">Datos de cuenta</h2>
        <dl className={styles.details}>
          <div>
            <dt>Correo electrónico</dt>
            <dd>{profile.email}</dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd>{profile.isVerified ? 'Verificada' : 'Pendiente de verificación'}</dd>
          </div>
          <div>
            <dt>Registro</dt>
            <dd>{new Date(profile.registrationDate).toLocaleDateString('es-MX')}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}

export function ProfilePage() {
  const { session, profile, profileStatus, refreshProfile } = useSession();
  const decorated = session?.roleId === 1 || session?.roleId === 2;

  return (
    <div className={decorated ? styles.decorated : undefined}>
      <div className={styles.page}>
        {profileStatus === 'loading' && <output>Cargando perfil…</output>}
        {profileStatus === 'error' && (
          <div role="alert">
            No se pudo cargar el perfil.{' '}
            <button type="button" onClick={() => void refreshProfile().catch(() => undefined)}>
              Reintentar
            </button>
          </div>
        )}
        {!profile && profileStatus === 'ready' && <p>No hay datos de perfil disponibles.</p>}
        {profile && <ProfileForm key={profile.id} profile={profile} />}
      </div>
    </div>
  );
}
