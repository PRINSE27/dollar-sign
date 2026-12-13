import Logo from '../components/Logo.jsx';

const collections = [
  { id: 'sneakers', name: 'Sneakers', text: 'Low, mid and high' },
  { id: 'watches', name: 'Watches', text: 'Heritage, chronograph, marine' },
  { id: 'sunglasses', name: 'Sunglasses', text: 'Aviator, square, round' },
];

export default function Home() {
  return (
    <>
      <div className="hero">
        <Logo big />
        <p className="kick">Sneakers · Watches · Eyewear</p>
        <h1>Wear your worth</h1>
        <a className="button" href="#sneakers">Design your pair</a>
      </div>
      <div className="cards">
        {collections.map(item => (
          <a key={item.id} href={'#' + item.id}>
            <h2>{item.name}</h2>
            <p>{item.text}</p>
          </a>
        ))}
      </div>
    </>
  );
}