import * as Today from './screens/today.js';
import * as Week from './screens/week.js';
import * as Insights from './screens/insights.js';
import * as Review from './screens/review.js';

const screens = {
  today: { label: 'Today', icon: '✓', module: Today },
  week: { label: 'Week', icon: '▦', module: Week },
  insights: { label: 'Insights', icon: '◉', module: Insights },
  review: { label: 'Review', icon: '✎', module: Review },
};

let activeScreen = 'today';

function main() {
  return document.getElementById('main');
}

function renderNav() {
  const nav = document.getElementById('bottom-nav');
  nav.innerHTML = '';
  Object.entries(screens).forEach(([key, screen]) => {
    const btn = document.createElement('button');
    btn.className = `nav-btn${key === activeScreen ? ' active' : ''}`;
    btn.setAttribute('aria-label', screen.label);
    btn.setAttribute('aria-current', key === activeScreen ? 'page' : 'false');

    const icon = document.createElement('div');
    icon.className = 'nav-icon';
    icon.textContent = screen.icon;
    btn.appendChild(icon);

    const label = document.createElement('div');
    label.textContent = screen.label;
    btn.appendChild(label);

    if (key === 'review' && Review.hasPendingReview()) {
      const badge = document.createElement('div');
      badge.className = 'nav-badge';
      btn.appendChild(badge);
    }

    btn.addEventListener('click', () => navigate(key));
    nav.appendChild(btn);
  });
}

function navigate(key) {
  activeScreen = key;
  window.scrollTo(0, 0);
  renderNav();
  screens[key].module.render(main());
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch(err => {
        console.error('Service worker registration failed', err);
      });
    });
  }
}

function init() {
  renderNav();
  screens[activeScreen].module.render(main());
  registerServiceWorker();
}

init();
