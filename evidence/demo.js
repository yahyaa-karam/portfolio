for (const link of document.querySelectorAll('[data-demo-scroll]')) {
  link.addEventListener('click', event => {
    const id = link.dataset.demoScroll;
    const target = document.getElementById(id === 'top' ? 'demo-top' : id);
    if (!target) return;
    event.preventDefault();
    const previous = document.querySelector('.demo-active');
    if (previous) previous.classList.remove('demo-active');
    target.classList.add('demo-active');
    target.focus({preventScroll:true});
    window.scrollTo({top:id==='top' ? 0 : target.offsetTop, behavior:'instant'});
  });
}
