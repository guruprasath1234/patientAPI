/* Coalition Technologies FED Skills Test – SPA (Vanilla JS)
   Notes:
   - We DO NOT hard-code the Basic Auth token. We compute it at runtime using btoa().
   - We only render data for Jessica Taylor per the instructions.
*/

const API_URL = "https://fedskillstest.coalitiontechnologies.workers.dev";

const state = {
  patient: null,
  chart: null,
};

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, children = []) => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  (Array.isArray(children) ? children : [children])
    .filter(Boolean)
    .forEach((child) => node.append(child));
  return node;
};

async function fetchPatients() {
  // Build Basic Auth header without hardcoding the encoded token
  const username = "coalition";
  const password = "skills-test";
  const auth = "Basic " + btoa(`${username}:${password}`);

  const res = await fetch(API_URL, {
    headers: { Authorization: auth },
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return res.json();
}

function pickJessica(patients) {
  // Handle either an array or an object with 'patients' key
  const list = Array.isArray(patients) ? patients : patients?.patients || [];
  const jess = list.find(
    (p) =>
      (p.name || p.full_name || "").toLowerCase() === "jessica taylor"
  );
  return jess || null;
}

function fmtPhone(v) {
  if (!v) return "—";
  return v;
}

function fmtDOB(v) {
  if (!v) return "—";
  const d = new Date(v);
  if (isNaN(d)) return v;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function populateProfile(p) {
  $("#patientName").textContent = p.name || "Jessica Taylor";
  $("#patientAvatar").src =
    p.profile_picture || p.avatar || "https://i.pravatar.cc/200?img=5";
  $("#dob").textContent = fmtDOB(p.date_of_birth || p.dob);
  $("#gender").textContent = p.gender || "Female";
  $("#phone").textContent = fmtPhone(p.phone_number || p.phone || p.contact);
  $("#emergency").textContent = fmtPhone(
    p.emergency_contact?.phone || p.emergency_contact || p.emergency || "—"
  );
  $("#insurance").textContent = p.insurance_type || p.insurance || "—";

  // Sidebar list (only Jessica)
  const li = el("li", { className: "active" }, [
    el("img", {
      className: "avatar",
      src: p.profile_picture || "https://i.pravatar.cc/100?img=5",
      alt: "Jessica Taylor avatar",
    }),
    el("div", { className: "meta" }, [
      el("strong", { textContent: "Jessica Taylor" }),
      el("small", { textContent: p.gender ? `${p.gender}, ${p.age || ""}`.trim() : "" }),
    ]),
  ]);
  $("#patientList").replaceChildren(li);
}

function computeLastSixMonths(history) {
  // history: array containing objects with month/year and blood pressure
  if (!Array.isArray(history)) return { labels: [], sys: [], dia: [] };

  // Try to pick the most recent 6 entries by date fields
  const parsed = history
    .map((h) => {
      const month = h.month || h.label || h.date || h?.timestamp || "";
      const year = h.year || (h.date ? new Date(h.date).getFullYear() : null);
      const bp = h.blood_pressure || h.bp || h.bloodPressure;
      const systolic = h?.blood_pressure?.systolic ?? h.systolic ?? bp?.systolic ?? null;
      const diastolic = h?.blood_pressure?.diastolic ?? h.diastolic ?? bp?.diastolic ?? null;

      // Build a display label
      let label = "";
      if (typeof month === "string" && year) label = `${month} ${year}`;
      else if (h.date) {
        const d = new Date(h.date);
        label = d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
      } else if (typeof month === "string") label = month;
      else label = "—";

      // Attempt to compute Date for sorting
      let sortKey;
      if (h.date) sortKey = +new Date(h.date);
      else if (year && typeof month === "string") sortKey = +new Date(`${month} 01, ${year}`);
      else sortKey = 0;

      return { label, systolic, diastolic, sortKey };
    })
    .sort((a, b) => b.sortKey - a.sortKey)
    .slice(0, 6)
    .reverse();

  return {
    labels: parsed.map((x) => x.label),
    sys: parsed.map((x) => Number(x.systolic) || 0),
    dia: parsed.map((x) => Number(x.diastolic) || 0),
  };
}

function renderVitals(history) {
  if (!Array.isArray(history) || history.length === 0) return;

  // Pick the most recent point
  const latest = history
    .map((h) => ({ ...h, _d: h.date ? +new Date(h.date) : 0 }))
    .sort((a, b) => b._d - a._d)[0];

  const rr = latest?.respiratory_rate?.value ?? latest?.respiratory_rate ?? latest?.rr;
  const temp = latest?.temperature?.value ?? latest?.temperature;
  const hr = latest?.heart_rate?.value ?? latest?.heart_rate ?? latest?.hr;

  $("#respiratoryRate").textContent = rr ? `${rr} bpm` : "—";
  $("#temperature").textContent = temp ? `${temp}°F` : "—";
  $("#heartRate").textContent = hr ? `${hr} bpm` : "—";
}

function renderChart(data) {
  const ctx = document.getElementById("bpChart");
  if (state.chart) state.chart.destroy();

  state.chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [
        {
          label: "Systolic",
          data: data.sys,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 3,
          borderColor: getComputedStyle(document.documentElement).getPropertyValue("--accent-2"),
        },
        {
          label: "Diastolic",
          data: data.dia,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 3,
          borderColor: getComputedStyle(document.documentElement).getPropertyValue("--accent"),
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: false, ticks: { stepSize: 20 } },
      },
      plugins: {
        legend: { display: false },
        tooltip: { mode: "index", intersect: false },
      },
    },
  });

  // Set a fixed height for accessibility
  ctx.parentElement.style.height = "240px";
}

function renderDiagnostics(list) {
  const tbody = $("#diagnosticTable");
  tbody.replaceChildren();
  if (!Array.isArray(list) || list.length === 0) {
    tbody.append(el("tr", {}, el("td", { colSpan: 3, className: "muted", textContent: "No diagnostic entries." })));
    return;
  }
  list.forEach((row) => {
    const tr = el("tr", {}, [
      el("td", { textContent: row.name || row.problem || row.title || "—" }),
      el("td", { textContent: row.description || "—" }),
      el("td", { textContent: row.status || row.state || "—" }),
    ]);
    tbody.append(tr);
  });
}

function renderLabs(list) {
  const ul = $("#labResults");
  ul.replaceChildren();
  if (!Array.isArray(list) || list.length === 0) {
    ul.append(el("li", { className: "muted", textContent: "No lab results." }));
    return;
  }
  list.slice(0, 6).forEach((item) => {
    const li = el("li", {}, [
      el("span", { className: "dl", textContent: item.name || item.title || "Result" }),
      el(
        "a",
        {
          href: "#",
          className: "icon-btn",
          "aria-label": `Download ${item.name || "result"}`,
          title: "Download",
        },
        "⬇️"
      ),
    ]);
    ul.append(li);
  });
}

async function init() {
  try {
    const data = await fetchPatients();
    const jess = pickJessica(data);
    if (!jess) throw new Error("Jessica Taylor not found in API.");
    state.patient = jess;

    populateProfile(jess);
    renderDiagnostics(jess.diagnostic_list || jess.diagnostics || []);
    renderLabs(jess.lab_results || jess.labs || []);

    const hist = jess.diagnosis_history || jess.history || [];
    renderVitals(hist);
    const chartData = computeLastSixMonths(hist);
    renderChart(chartData);
  } catch (err) {
    console.error(err);
    alert("Failed to load data. Please try again later.");
  }
}

document.addEventListener("DOMContentLoaded", init);
