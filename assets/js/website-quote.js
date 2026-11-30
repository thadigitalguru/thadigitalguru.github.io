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
  };

  function steps(draft) {
    const scope = draft.answers.status === 'existing' ? ['improvement'] : ['products', 'payments'];
    return ['platform', 'status', ...scope, 'emails', 'support', 'contact', 'estimate'];
  }

  function answer(draft, key, value) {
    const order = steps(draft);
    if (!order.includes(key) || !questions[key]) throw new Error('Unknown question');
    const question = questions[key];
    if (!question.options.some(option => option.value === value)) throw new Error('Unknown option');
    const answers = { ...draft.answers, [key]: value };
    // A changed earlier choice invalidates downstream answers and the old estimate.
    if (draft.answers[key] !== undefined && draft.answers[key] !== value) {
      for (const later of order.slice(order.indexOf(key) + 1)) delete answers[later];
    }
    for (const saved of Object.keys(answers)) {
      if (!steps({ ...draft, answers }).includes(saved)) delete answers[saved];
    }
    return { ...draft, answers, index: order.indexOf(key) + 1 };
  }

  function summary(draft) {
    const project = draft.answers.status === 'existing' ? 'Improve an existing ecommerce store' : 'New ecommerce store';
    return [['Project', project], ...steps(draft).filter(key => key !== 'status' && questions[key] && draft.answers[key] !== undefined).map(key => {
      const option = questions[key].options.find(item => item.value === draft.answers[key]);
      return [questions[key].label, option.label];
    })];
  }

  function budget(draft) {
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
  let draft = { type: 'store', answers: {}, email: '', index: 0 };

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
      draft = { type: 'store', answers: {}, email: '', index: 0 };
      render();
    }, 'quote-copy'));
  }

  function render(focus = true) {
    content.replaceChildren();
    const order = steps(draft);
    const key = order[draft.index];
    document.getElementById('quote-budget').textContent = draft.answers.status === 'existing'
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
      const options = element('div', null, 'quote-options');
      for (const option of question.options) {
        const choice = button(option.label, () => {
          draft = answer(draft, key, option.value);
          render();
        }, 'quote-option');
        choice.setAttribute('aria-pressed', String(draft.answers[key] === option.value));
        options.append(choice);
      }
      content.append(options);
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
