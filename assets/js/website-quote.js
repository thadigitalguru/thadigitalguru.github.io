(function () {
  'use strict';

  const yesNo = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];
  const questions = {
    platform: { title: 'Which platform would you like for your store?', label: 'Platform', options: [
      { value: 'shopify', label: 'Shopify' },
      { value: 'wordpress', label: 'WordPress / WooCommerce' },
    ] },
    status: { title: 'Do you already have a Shopify or WordPress store?', label: 'Store', options: [
      { value: 'new', label: 'I want to create a new store' },
      { value: 'existing', label: 'I already have a store' },
    ] },
    improvement: { title: 'What would you like to improve in your store?', label: 'Main improvement', options: [
      { value: 'sales', label: 'Increase sales/conversions' },
      { value: 'design', label: 'Improve design/look' },
      { value: 'speed', label: 'Improve speed/performance' },
      { value: 'advice', label: 'Not sure (need expert help)' },
    ] },
    products: { title: 'How many products does your store have?', label: 'Products', options: [
      { value: '1-10', label: '1 – 10' }, { value: '10-25', label: '10 – 25' },
      { value: '25-50', label: '25 – 50' }, { value: '50+', label: 'Above 50' },
    ] },
    payments: { title: 'Do you need payment integration?', label: 'Payment integration', options: yesNo },
    emails: { title: 'Do you want automated email flows?', label: 'Automated email flows', options: [
      { value: 'yes', label: 'Yes (welcome, abandoned cart, etc)' }, yesNo[1],
    ] },
    support: { title: 'Do you want 2 weeks support & training?', label: 'Two-week support & training', options: [
      { value: 'yes', label: 'Yes – support for the first two weeks' }, yesNo[1],
    ] },
    project: { title: 'What do you need help with?', label: 'Website project', options: [
      { value: 'new', label: 'New Website', description: 'Starting from scratch' },
      { value: 'redesign', label: 'Redesign Existing Site', description: 'Give your current site a modern look' },
    ] },
    size: { title: 'How big is the project?', label: 'Project size', options: [
      { value: 'landing', label: 'One-Page Landing Page' },
      { value: 'business', label: 'Standard Business Site (5–10 Pages)' },
      { value: 'complex', label: 'Large Corporate / Complex Portal' },
    ] },
    features: { title: 'Key Features Needed:', label: 'Key features', multiple: true, options: [
      { value: 'bookings', label: 'Online Bookings/Reservations', description: 'Perfect for salons, hotels, and doctors' },
      { value: 'crm', label: 'CRM/POS Integration', description: 'Sync with Uza Point or other tools' },
    ] },
    ownership: { title: 'The “Ownership” Guarantee', label: 'Editing & maintenance', description: 'Do you want to be able to update your own text, images, and prices without calling a developer?', options: [
      { value: 'self', label: 'Yes! I want full control.', description: 'Includes training videos + easy dashboard.' },
      { value: 'managed', label: 'No, I’ll pay for monthly maintenance.' },
    ] },
    growth: { title: 'Growth & Marketing:', label: 'Growth & marketing', multiple: true, options: [
      { value: 'whatsapp', label: 'WhatsApp Click-to-Chat' },
      { value: 'seo', label: 'Basic SEO (Be found on Google)' },
    ] },
  };

  function steps(draft) {
    if (draft.type === 'website') return ['project', 'size', 'features', 'ownership', 'growth', 'contact', 'estimate'];
    const scope = draft.answers.status === 'existing' ? ['improvement'] : ['products', 'payments'];
    return ['platform', 'status', ...scope, 'emails', 'support', 'contact', 'estimate'];
  }

  function answer(draft, key, value) {
    const order = steps(draft);
    if (!order.includes(key) || !questions[key]) throw new Error('Unknown question');
    const question = questions[key];
    const values = question.multiple ? value : [value];
    if (!Array.isArray(values) || values.some(item => !question.options.some(option => option.value === item))) throw new Error('Unknown option');
    if (question.multiple) value = question.options.filter(option => values.includes(option.value)).map(option => option.value);
    const answers = { ...draft.answers, [key]: value };
    // A changed earlier choice invalidates downstream answers and the old estimate.
    if (draft.answers[key] !== undefined && JSON.stringify(draft.answers[key]) !== JSON.stringify(value)) {
      for (const later of order.slice(order.indexOf(key) + 1)) delete answers[later];
    }
    for (const saved of Object.keys(answers)) {
      if (!steps({ ...draft, answers }).includes(saved)) delete answers[saved];
    }
    return { ...draft, answers, index: order.indexOf(key) + 1 };
  }

  function summary(draft) {
    const project = draft.type === 'website'
      ? (draft.answers.project === 'redesign' ? 'Redesign an existing website' : 'New general website')
      : (draft.answers.status === 'existing' ? 'Improve an existing ecommerce store' : 'New ecommerce store');
    return [['Project', project], ...steps(draft).filter(key => !['status', 'project'].includes(key) && questions[key] && draft.answers[key] !== undefined).map(key => {
      const question = questions[key];
      const values = question.multiple ? draft.answers[key] : [draft.answers[key]];
      const labels = question.options.filter(option => values.includes(option.value)).map(option => option.label);
      return [question.label, labels.join('; ') || 'None selected'];
    })];
  }

  function budget(draft) {
    if (draft.type === 'website') return {
      title: 'Your project is ready to price', range: 'A tailored quote',
      note: 'Your website quote will cover the agreed pages and features. Send your brief for a scope review and confirmed price. Hosting, paid tools and any monthly maintenance will be agreed separately.',
    };
    if (draft.answers.status !== 'existing' && draft.answers.platform === 'shopify') return {
      title: 'Your reference budget', range: 'KSh 65,000–120,000',
      note: 'This is the typical range for a new Shopify store, not a calculated or final quote. Your selected features, integrations and support will be scoped before pricing is confirmed. Platform subscriptions, hosting, paid themes, apps and third-party fees are separate.',
    };
    const scope = draft.answers.status === 'existing' ? 'Existing-store improvements' : 'WordPress / WooCommerce projects';
    return { title: 'Your project is ready to price', range: 'A tailored quote', note: `${scope} are priced after a scope review. Send this brief and I’ll confirm the work and cost before you commit. Hosting, plugins and third-party fees will be discussed separately.` };
  }

  function brief(draft) {
    const result = budget(draft);
    return ['Website development inquiry', ...summary(draft).map(([label, value]) => `${label}: ${value}`), '', `${result.title}: ${result.range}`, result.note, '', `Reply email: ${draft.email || ''}`, '', 'My business / website URL:', 'My goal:', ''].join('\n');
  }

  function emailLink(recipient, draft) {
    return `mailto:${recipient}?subject=${encodeURIComponent('Website development quote request')}&body=${encodeURIComponent(brief(draft))}`;
  }

  const api = { questions, steps, answer, summary, budget, brief, emailLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  const builder = document.getElementById('quote-builder');
  if (!builder) return;
  const content = document.getElementById('quote-step');
  const back = document.getElementById('quote-back');
  const progress = document.getElementById('quote-progress');
  const progressLabel = document.getElementById('quote-progress-label');
  const drafts = {
    store: { type: 'store', answers: {}, email: '', index: 0 },
    website: { type: 'website', answers: {}, email: '', index: 0 },
  };
  let draft = drafts.store;
  const types = document.getElementById('quote-types');
  types.setAttribute('role', 'group');
  for (const [type, label] of [['store', 'Ecommerce Store'], ['website', 'General Website']]) {
    const choice = button(label, () => {
      if (draft.type === type) return;
      drafts[draft.type] = draft;
      draft = drafts[type];
      render();
    });
    choice.dataset.projectType = type;
    choice.setAttribute('aria-controls', 'quote-builder');
    types.append(choice);
  }
  types.hidden = false;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, action, className) {
    const node = element('button', text, className);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function heading(text) {
    const node = element('h2', text);
    node.id = 'quote-question';
    node.tabIndex = -1;
    content.append(node);
    return node;
  }

  function optionText(option) {
    const text = element('span', option.label);
    if (option.description) text.append(element('small', option.description));
    return text;
  }

  function renderMultiple(key, question) {
    const fieldset = element('fieldset');
    fieldset.append(element('legend', 'Choose any that apply (optional)'));
    const options = element('div', null, 'quote-options');
    for (const option of question.options) {
      const label = element('label', null, 'quote-option');
      const input = element('input');
      Object.assign(input, { type: 'checkbox', name: key, value: option.value, id: `quote-${key}-${option.value}`, checked: (draft.answers[key] || []).includes(option.value) });
      label.htmlFor = input.id;
      label.append(input, optionText(option));
      options.append(label);
      input.addEventListener('change', () => {
        const index = draft.index;
        draft = answer(draft, key, [...options.querySelectorAll('input:checked')].map(item => item.value));
        draft.index = index;
      });
    }
    fieldset.append(options);
    content.append(fieldset, button(key === 'growth' ? 'Get My Quote' : 'Continue', () => {
      draft = answer(draft, key, [...options.querySelectorAll('input:checked')].map(item => item.value));
      render();
    }, 'quote-primary'));
  }

  function renderContact() {
    heading('Where should I reply with your quote?');
    content.append(element('p', 'See your summary here first. Then email your brief to request a confirmed quote.', 'quote-note'));
    const form = element('form');
    form.setAttribute('aria-labelledby', 'quote-question');
    const label = element('label', 'Your email address (required)');
    label.htmlFor = 'quote-email';
    const input = element('input');
    Object.assign(input, { id: 'quote-email', name: 'email', type: 'email', required: true, autocomplete: 'email', placeholder: 'you@example.com', value: draft.email, maxLength: 254 });
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('aria-invalid', 'false');
    const error = element('p', 'Enter an email address in the format you@example.com.', 'quote-error');
    error.id = 'quote-email-error';
    error.hidden = true;
    input.addEventListener('invalid', () => {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      error.hidden = false;
    });
    input.addEventListener('input', () => {
      draft.email = input.value;
      if (input.validity.valid) {
        input.setAttribute('aria-invalid', 'false');
        input.removeAttribute('aria-describedby');
        error.hidden = true;
      }
    });
    const submit = element('button', 'See my estimate', 'quote-primary');
    submit.type = 'submit';
    form.append(label, input, error, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      draft.email = input.value.trim();
      draft.index++;
      render();
    });
    content.append(form, element('p', 'Nothing is sent automatically. Your details stay in this page until you choose to email your brief.', 'quote-note'));
  }

  function renderEstimate() {
    const result = budget(draft);
    heading(result.title);
    content.append(element('p', result.range, 'quote-range'), element('p', result.note, 'quote-note'));
    const list = element('dl', null, 'quote-summary');
    for (const [label, value] of summary(draft)) {
      const row = element('div');
      row.append(element('dt', label), element('dd', value));
      list.append(row);
    }
    content.append(list);
    const send = element('a', 'Email my brief & discuss the quote', 'quote-primary');
    send.href = emailLink(builder.dataset.recipient, draft);
    content.append(send, element('p', 'Opens your email app with your choices filled in. Add your website URL and goal, then send it when you’re ready.', 'quote-note'));
    const copy = button('Copy my project brief', async () => {
      try {
        await navigator.clipboard.writeText(brief(draft));
        status.textContent = 'Project brief copied. Paste it into your preferred email app.';
      } catch {
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
        status.textContent = 'Select and copy the project brief below.';
      }
    }, 'quote-copy');
    const status = element('p', '', 'quote-note');
    status.setAttribute('role', 'status');
    const fallback = element('textarea');
    fallback.readOnly = true;
    fallback.setAttribute('aria-label', 'Your project brief');
    fallback.value = brief(draft);
    fallback.hidden = true;
    content.append(copy, status, fallback, button('Start again', () => {
      draft = { type: draft.type, answers: {}, email: '', index: 0 };
      render();
    }, 'quote-copy'));
  }

  function render(focus = true) {
    content.replaceChildren();
    const order = steps(draft);
    const key = order[draft.index];
    for (const choice of types.querySelectorAll('button')) choice.setAttribute('aria-pressed', String(choice.dataset.projectType === draft.type));
    document.getElementById('quote-title').textContent = draft.type === 'website' ? 'Build a Website That Works for Your Business' : 'Build a Store That Actually Sells';
    document.getElementById('quote-budget').textContent = draft.type === 'website'
      ? 'A new website or a redesign: start with what you need. I’ll confirm a tailored quote after reviewing your brief.'
      : draft.answers.status === 'existing'
      ? 'Already have a store? Let’s focus on what needs to improve. I’ll confirm pricing after reviewing your brief.'
      : draft.answers.platform === 'wordpress'
        ? 'WordPress / WooCommerce: a store you can manage, with a quote tailored to your project.'
        : 'Most new Shopify stores I build range between KSh 65,000–120,000. Your final quote depends on the scope.';
    progress.max = order.length;
    progress.value = draft.index + 1;
    progressLabel.textContent = key === 'estimate' ? 'Your project summary' : `Step ${draft.index + 1} of ${order.length - 1}`;
    back.hidden = draft.index === 0;
    if (key === 'contact') renderContact();
    else if (key === 'estimate') renderEstimate();
    else {
      const question = questions[key];
      heading(question.title);
      if (question.description) content.append(element('p', question.description, 'quote-note'));
      if (question.multiple) renderMultiple(key, question);
      else {
        const options = element('div', null, 'quote-options');
        for (const option of question.options) {
          const choice = button(option.label, () => {
            draft = answer(draft, key, option.value);
            render();
          }, 'quote-option');
          choice.replaceChildren(optionText(option));
          if (option.description) choice.classList.add('quote-option-described');
          choice.setAttribute('aria-pressed', String(draft.answers[key] === option.value));
          options.append(choice);
        }
        content.append(options);
      }
    }
    if (focus) document.getElementById('quote-question').focus();
  }

  back.addEventListener('click', () => {
    draft.index = Math.max(0, draft.index - 1);
    render();
  });
  builder.hidden = false;
  render(false);
})();
