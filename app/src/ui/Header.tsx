import { goBack, navigate, route } from '../app/navigation';
import { tapFeedback } from '../state/haptics';
import { tabLabel } from './BottomBar';
import { Icon } from './Icon';

export function Header() {
  const current = route.value;
  const inSettings = current.kind === 'ajustes';
  const title = inSettings ? 'Ajustes' : tabLabel(current.tab);
  return (
    <header class="topbar">
      {inSettings ? (
        <button
          type="button"
          class="icon-btn"
          aria-label="Volver"
          onClick={() => {
            tapFeedback();
            goBack();
          }}
        >
          <Icon name="back" />
        </button>
      ) : (
        <span class="brand" aria-hidden="true">
          <img src="icon-192.png" width="28" height="28" alt="" decoding="async" />
        </span>
      )}
      <h1 class="topbar-title">
        <span class="topbar-app">ValidLance</span>
        <span class="topbar-sep" aria-hidden="true">
          ·
        </span>
        {title}
      </h1>
      {inSettings ? (
        <span class="icon-btn-space" />
      ) : (
        <a
          class="icon-btn"
          href="#/ajustes"
          aria-label="Ajustes"
          onClick={(event) => {
            event.preventDefault();
            tapFeedback();
            navigate({ kind: 'ajustes' });
          }}
        >
          <Icon name="settings" />
        </a>
      )}
    </header>
  );
}
