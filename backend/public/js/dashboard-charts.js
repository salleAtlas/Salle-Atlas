document.addEventListener('DOMContentLoaded', function () {
  const dataEl = document.getElementById('dashboard-data');
  const canvas = document.getElementById('revenueChart');
  if (!dataEl || !canvas || typeof Chart === 'undefined') {
    return;
  }

  let parsed = { labels: [], values: [] };
  try {
    parsed = JSON.parse(dataEl.textContent);
  } catch (e) {
    return;
  }

  new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: parsed.labels || [],
      datasets: [
        {
          label: 'Revenus (DT)',
          data: parsed.values || [],
          backgroundColor: '#c1834e',
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: '#efe7dc' },
        },
        x: {
          grid: { display: false },
        },
      },
    },
  });
});
