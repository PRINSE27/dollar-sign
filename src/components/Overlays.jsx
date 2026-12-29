import { useShop } from '../hooks/Shop.jsx';

const rupees = n => '₹' + n.toLocaleString('en-IN');

// The small message at the bottom and the window that opens for the bag and photos
export default function Overlays() {
  const { message, modal, close, bag, removeFromBag, emptyBag, open } = useShop();

  const checkout = () => {
    emptyBag();
    open({ type: 'done' });
  };

  let body = null;
  if (modal?.type === 'photo') {
    body = (
      <>
        <h2>Your design</h2>
        <img className="big" src={modal.image} alt="Your design" />
        <p className="note">Right-click the picture, or press and hold on a phone, to save it.</p>
      </>
    );
  } else if (modal?.type === 'done') {
    body = (
      <>
        <h2>Demo complete</h2>
        <p className="note">No order was placed and no payment was taken.</p>
      </>
    );
  } else if (modal?.type === 'bag') {
    body = (
      <>
        <h2>Your bag</h2>
        {bag.length === 0 && <p className="note">Your bag is empty.</p>}
        {bag.map(item => (
          <div className="item" key={item.id}>
            <img src={item.image} alt="" />
            <span>{item.name}<br />{rupees(item.price)}</span>
            <button className="plain" aria-label="Remove" onClick={() => removeFromBag(item.id)}>✕</button>
          </div>
        ))}
        {bag.length > 0 && (
          <>
            <p className="total">Total {rupees(bag.reduce((sum, item) => sum + item.price, 0))}</p>
            <button className="solid" onClick={checkout}>Finish demo checkout</button>
          </>
        )}
      </>
    );
  }

  return (
    <>
      {modal && (
        <div className="backdrop" onClick={close}>
          <div className="modal" role="dialog" aria-modal="true" onClick={event => event.stopPropagation()}>
            <button className="plain close" aria-label="Close" onClick={close}>✕</button>
            {body}
          </div>
        </div>
      )}
      {message ? <div className="toast" role="status">{message}</div> : null}
    </>
  );
}