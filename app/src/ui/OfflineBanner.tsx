import { online } from '../state/pwa';
import { Icon } from './Icon';

export function OfflineBanner() {
  if (online.value) return null;
  return (
    <div class="offline" role="status">
      <Icon name="offline" size={18} />
      <span>Sin conexión. Lo tuyo sigue funcionando en este dispositivo.</span>
    </div>
  );
}
