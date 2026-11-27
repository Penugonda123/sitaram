import Link from 'next/link';
export default function Home(){
  return <main className="landing">
    <header className="site-head"><Link className="brand" href="/"><span className="brand-mark">❋</span><span>SITA RAMA<small>WEDDING ATELIER</small></span></Link><nav><Link href="/invite/sita-rama">Sample invitation</Link><Link className="nav-studio" href="/admin">Studio</Link></nav></header>
    <div className="home-grid">
      <section className="home-copy">
        <div className="eyebrow"><span/> DIVINE SITA RAMA KALYANAM</div>
        <h1>A beautiful<br/> <em>beginning.</em></h1>
        <p className="home-intro">Your invitation isn’t just an invite.<br/>It’s the first glimpse of your beautiful celebration.</p>
        <div className="home-actions"><Link className="button primary" href="/admin/new">Create your invitation</Link><Link className="button outline" href="/invite/sita-rama"><span aria-hidden="true">▷</span> Preview sample</Link></div>
        <ul className="features"><li><span>◇</span> Interactive e-invitations</li><li><span>⌖</span> Easy Google Maps</li><li><span>♫</span> Music & animations</li><li><span>✧</span> Completely personalized</li></ul>
      </section>
      <section className="home-visual" aria-label="Sita Rama invitation artwork">
        <Link className="art-card" href="/invite/sita-rama"><div className="art-outline"/><div className="art-title"><span>✦</span><small>THE DIVINE WEDDING</small><strong>Sita <i>&</i> Rama</strong><div className="art-label">OPEN INVITATION</div></div></Link>
        <div className="visual-caption"><span>✧</span><span>DIVINE SITA RAMA KALYANAM</span><span>✧</span></div>
      </section>
    </div>
    <footer className="site-foot"><span>SITA RAMA WEDDING ATELIER</span><span>✧</span><Link href="/admin">Invitation studio</Link></footer>
  </main>;
}
