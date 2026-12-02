const form = document.getElementById('settings');
const status = document.getElementById('status');
const pathLabel = document.getElementById('path');

let fields = [];

function getPath(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  let current = obj;
  for (const key of keys) {
    current[key] ??= {};
    current = current[key];
  }
  current[last] = value;
}

function input(field, value) {
  const id = `field-${field.path}`;
  switch (field.type) {
    case 'boolean': {
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.id = id;
      box.checked = Boolean(value);
      return box;
    }
    case 'number': {
      const number = document.createElement('input');
      number.type = 'number';
      number.id = id;
      number.value = String(value);
      if (field.min !== undefined) {
        number.min = String(field.min);
      }
      return number;
    }
    case 'text': {
      const area = document.createElement('textarea');
      area.id = id;
      area.rows = 4;
      area.value = value;
      return area;
    }
    case 'list': {
      const area = document.createElement('textarea');
      area.id = id;
      area.rows = Math.max(2, value.length + 1);
      area.value = value.join('\n');
      return area;
    }
    default: {
      const text = document.createElement('input');
      text.type = 'text';
      text.id = id;
      text.value = value;
      return text;
    }
  }
}

function readInput(field) {
  const element = document.getElementById(`field-${field.path}`);
  switch (field.type) {
    case 'boolean':
      return element.checked;
    case 'number':
      return element.value === '' ? NaN : Number(element.value);
    case 'list':
      return element.value.split('\n');
    default:
      return element.value;
  }
}

function render(config) {
  const sections = new Map();
  for (const field of fields) {
    sections.set(field.section, [...(sections.get(field.section) ?? []), field]);
  }
  form.replaceChildren();
  for (const [title, sectionFields] of sections) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'panel';
    const legend = document.createElement('legend');
    legend.textContent = title;
    fieldset.append(legend);
    for (const field of sectionFields) {
      const row = document.createElement('div');
      row.className = `setting ${field.type}`;
      const label = document.createElement('label');
      label.htmlFor = `field-${field.path}`;
      label.textContent = field.label;
      const help = document.createElement('p');
      help.className = 'muted help';
      help.textContent = field.help;
      row.append(label, input(field, getPath(config, field.path)), help);
      fieldset.append(row);
    }
    form.append(fieldset);
  }
  const save = document.createElement('button');
  save.type = 'submit';
  save.textContent = 'Save';
  form.append(save);
}

function showErrors(errors) {
  status.textContent = errors.join(' ');
  status.className = errors.length > 0 ? 'error' : 'muted';
}

async function load() {
  const response = await fetch('/api/config');
  const data = await response.json();
  fields = data.fields;
  pathLabel.textContent = data.path;
  render(data.config);
  showErrors(data.errors);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const config = {};
  for (const field of fields) {
    setPath(config, field.path, readInput(field));
  }
  status.className = 'muted';
  status.textContent = 'Saving…';
  const response = await fetch('/api/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  const data = await response.json();
  if (!response.ok) {
    showErrors(data.errors ?? [data.error]);
    return;
  }
  render(data.config);
  status.className = 'muted';
  status.textContent = 'Saved.';
});

load().catch((error) => showErrors([`Could not load settings: ${error.message}`]));
