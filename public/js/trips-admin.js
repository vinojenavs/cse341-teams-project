document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("trips-admin-container");
  const statusEl = document.getElementById("trip-admin-status");
  const feedbackEl = document.getElementById("trip-admin-feedback");
  const editPanel = document.getElementById("trip-edit-panel");
  const editForm = document.getElementById("edit-trip-form");
  const cancelEditBtn = document.getElementById("cancel-edit-btn");

  const keyInput = document.getElementById("edit-trip-key");
  const nameInput = document.getElementById("edit-trip-name");
  const regionInput = document.getElementById("edit-trip-region");
  const startStationSelect = document.getElementById("edit-trip-start-station");
  const endStationSelect = document.getElementById("edit-trip-end-station");
  const scheduleSelect = document.getElementById("edit-trip-schedule");
  const durationInput = document.getElementById("edit-trip-duration");
  const distanceInput = document.getElementById("edit-trip-distance");
  const seasonInput = document.getElementById("edit-trip-season");
  const descriptionInput = document.getElementById("edit-trip-description");

  if (!container || !statusEl || !feedbackEl) return;

  let trips = [];
  let stationOptions = [];
  let scheduleOptions = [];

  function setFeedback(message, isError = false) {
    feedbackEl.textContent = message || "";
    feedbackEl.dataset.error = isError ? "true" : "false";
  }

  function getTripIdentifier(trip) {
    return String(trip.id || trip._id);
  }

  function collectExistingOptions(tripList) {
    const stations = new Set();
    const schedulesMap = new Map();

    for (const trip of tripList) {
      if (trip.startStation) stations.add(String(trip.startStation));
      if (trip.endStation) stations.add(String(trip.endStation));

      const rawSchedules = Array.isArray(trip.schedules) ? trip.schedules : [];
      for (const sched of rawSchedules) {
        if (!sched) continue;
        const schedId = typeof sched === "object" ? String(sched.id || sched._id || "") : String(sched);
        if (!schedId) continue;
        const label =
          typeof sched === "object"
            ? `${schedId} (${sched.departureTime || ""}${sched.arrivalTime ? ` -> ${sched.arrivalTime}` : ""})`
            : schedId;
        schedulesMap.set(schedId, label);
      }

      if (trip.scheduleId !== undefined && trip.scheduleId !== null && String(trip.scheduleId) !== "") {
        const sid = String(trip.scheduleId);
        if (!schedulesMap.has(sid)) {
          schedulesMap.set(sid, `Schedule ${sid}`);
        }
      }
    }

    stationOptions = Array.from(stations).sort((a, b) => a.localeCompare(b));
    scheduleOptions = Array.from(schedulesMap.entries()).map(([value, label]) => ({ value, label }));
  }

  async function loadSchedulesForTrip(tripId) {
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/schedules`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return [];
      const data = await res.json();
      const list = Array.isArray(data) ? data : Array.isArray(data.data) ? data.data : [];
      return list
        .map((s) => {
          const val = String(s.id || s._id || "");
          if (!val) return null;
          const timeText = s.departureTime ? `${s.departureTime}${s.arrivalTime ? ` -> ${s.arrivalTime}` : ""}` : "";
          return {
            value: val,
            label: timeText ? `${val} (${timeText})` : `Schedule ${val}`,
          };
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  function populateSelects(trip) {
    const currentStart = trip.startStation || "";
    const currentEnd = trip.endStation || "";
    const startChoices = Array.from(new Set([...stationOptions, currentStart].filter(Boolean)));
    const endChoices = Array.from(new Set([...stationOptions, currentEnd].filter(Boolean)));

    startStationSelect.innerHTML = "";
    for (const st of startChoices) {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      if (st === currentStart) opt.selected = true;
      startStationSelect.appendChild(opt);
    }

    endStationSelect.innerHTML = "";
    for (const st of endChoices) {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      if (st === currentEnd) opt.selected = true;
      endStationSelect.appendChild(opt);
    }

    const currentSched = trip.scheduleId !== undefined && trip.scheduleId !== null ? String(trip.scheduleId) : "";
    scheduleSelect.innerHTML = '<option value="">-- Keep Unchanged / None --</option>';
    for (const sch of scheduleOptions) {
      const opt = document.createElement("option");
      opt.value = sch.value;
      opt.textContent = sch.label;
      if (sch.value === currentSched) opt.selected = true;
      scheduleSelect.appendChild(opt);
    }
  }

  async function openEditForm(trip) {
    const tripId = getTripIdentifier(trip);
    keyInput.value = tripId;
    nameInput.value = trip.name || "";
    regionInput.value = trip.region || "";
    durationInput.value = trip.duration || "";
    distanceInput.value = trip.distance ?? "";
    seasonInput.value = trip.bestSeason || "";
    descriptionInput.value = trip.description || "";

    const fetchedSchedules = await loadSchedulesForTrip(trip.id || trip._id);
    const mergedMap = new Map(scheduleOptions.map((item) => [item.value, item.label]));
    for (const item of fetchedSchedules) {
      mergedMap.set(item.value, item.label);
    }
    scheduleOptions = Array.from(mergedMap.entries()).map(([value, label]) => ({ value, label }));

    populateSelects(trip);
    editPanel.hidden = false;
    nameInput.focus();
  }

  function renderTrips() {
    container.innerHTML = "";

    for (const trip of trips) {
      const tripId = getTripIdentifier(trip);
      const card = document.createElement("article");
      card.className = "trip-admin-card";
      card.dataset.tripId = tripId;

      const titleEl = document.createElement("h3");
      titleEl.textContent = `${trip.name || "Untitled Trip"} (${trip.region || "N/A"})`;

      const routeEl = document.createElement("p");
      routeEl.textContent = `Route: ${trip.startStation || "-"} -> ${trip.endStation || "-"}`;

      const metaEl = document.createElement("p");
      const schedText = trip.scheduleId ? ` | Schedule: ${trip.scheduleId}` : "";
      metaEl.textContent = `Duration: ${trip.duration || "-"} | Distance: ${trip.distance ?? "-"} km${schedText}`;

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => openEditForm(trip));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", async () => {
        setFeedback("");
        deleteBtn.disabled = true;

        try {
          const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, {
            method: "DELETE",
            headers: { Accept: "application/json" },
          });

          if (res.status === 401) {
            window.location.href = "/login";
            return;
          }

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || `Failed to delete trip (${res.status})`);
          }

          trips = trips.filter((t) => getTripIdentifier(t) !== tripId);
          collectExistingOptions(trips);
          statusEl.textContent = `Showing ${trips.length} trip${trips.length === 1 ? "" : "s"}.`;
          if (keyInput.value === tripId) {
            editPanel.hidden = true;
          }
          renderTrips();
          setFeedback("Trip deleted.", false);
        } catch (err) {
          console.error(err);
          setFeedback(err.message, true);
          deleteBtn.disabled = false;
        }
      });

      card.append(titleEl, routeEl, metaEl, editBtn, deleteBtn);
      container.appendChild(card);
    }
  }

  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    setFeedback("");

    const tripId = keyInput.value;
    if (!tripId) return;

    const payload = {
      name: nameInput.value.trim(),
      region: regionInput.value.trim(),
      startStation: startStationSelect.value,
      endStation: endStationSelect.value,
      duration: durationInput.value.trim(),
      distance: distanceInput.value === "" ? undefined : Number(distanceInput.value),
      bestSeason: seasonInput.value.trim(),
      description: descriptionInput.value.trim(),
    };

    if (scheduleSelect.value) {
      payload.scheduleId = scheduleSelect.value;
    }

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Failed to update trip (${res.status})`);
      }

      const updatedTrip = data.data || data;
      trips = trips.map((t) => (getTripIdentifier(t) === tripId ? updatedTrip : t));
      collectExistingOptions(trips);
      renderTrips();
      editPanel.hidden = true;
      setFeedback(`Updated trip "${updatedTrip.name || tripId}".`, false);
    } catch (err) {
      console.error(err);
      setFeedback(err.message, true);
    }
  });

  cancelEditBtn.addEventListener("click", () => {
    editPanel.hidden = true;
  });

  async function init() {
    statusEl.textContent = "Loading trips...";
    try {
      const res = await fetch("/api/trips?limit=50", {
        headers: { Accept: "application/json" },
      });

      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Failed to load trips (${res.status})`);
      }

      trips = Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
      collectExistingOptions(trips);
      statusEl.textContent =
        trips.length === 0
          ? "No trips found."
          : `Showing ${trips.length} trip${trips.length === 1 ? "" : "s"}.`;
      renderTrips();
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Unable to load trips.";
      setFeedback(err.message, true);
    }
  }

  init();
});