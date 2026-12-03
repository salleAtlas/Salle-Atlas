(function () {
  // Captured synchronously while this is still the executing <script> tag —
  // document.currentScript is no longer reliable once DOMContentLoaded fires.
  var scriptTag = document.currentScript;
  var roomId = scriptTag && scriptTag.getAttribute('data-room-id');

  function showReservationDetail(reservationId) {
    var modal = document.getElementById('reservationModal');
    var body = document.getElementById('reservationModalBody');
    body.textContent = 'Chargement...';
    modal.classList.add('open');

    fetch('/manager/reservations/' + reservationId)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var r = data.reservation;
        var clientLine = r.client
          ? '<p><strong>Client :</strong> ' + r.client.first_name + ' ' + r.client.last_name + ' (' + r.client.email + ')</p>'
          : '';
        body.innerHTML =
          '<p><strong>Reference :</strong> ' + r.reference_code + '</p>' +
          '<p><strong>Statut :</strong> ' + r.status + '</p>' +
          '<p><strong>Personnes :</strong> ' + r.number_of_people + '</p>' +
          '<p><strong>Montant :</strong> ' + r.total_amount + ' DT</p>' +
          clientLine;
      })
      .catch(function () {
        body.textContent = 'Erreur de chargement.';
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var calendarEl = document.getElementById('room-calendar');
    if (!calendarEl || !roomId || typeof FullCalendar === 'undefined') return;

    var calendar = new FullCalendar.Calendar(calendarEl, {
      initialView: 'timeGridWeek',
      headerToolbar: { left: 'prev,next today', center: 'title', right: 'timeGridWeek,timeGridDay' },
      height: 'auto',
      events: function (info, successCallback, failureCallback) {
        fetch('/manager/api/rooms/' + roomId + '/reservations?from=' + info.startStr + '&to=' + info.endStr)
          .then(function (res) { return res.json(); })
          .then(function (data) { successCallback(data.events || []); })
          .catch(failureCallback);
      },
      eventClick: function (clickInfo) {
        showReservationDetail(clickInfo.event.id);
      },
    });

    calendar.render();

    var backdrop = document.getElementById('reservationModal');
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    }
  });
})();
