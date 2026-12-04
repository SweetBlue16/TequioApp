import styles from './RoleBadge.module.css';

const roles: Record<number, readonly [string, string]> = {
  1: ['C', 'Comprador'],
  2: ['V', 'Vendedor'],
  3: ['A', 'Administrador'],
  4: ['AM', 'Administrador Maestro'],
};

export function RoleBadge({ roleId }: Readonly<{ roleId?: number }>) {
  const role = roleId && roles[roleId];
  if (!role) return null;
  return <span className={styles.badge} role="img" aria-label={role[1]}>{role[0]}</span>;
}
