import { useState } from 'react';
import { useShop } from '../hooks/Shop.jsx';

export default function Contact() {
  const shop = useShop();
  const [sent, setSent] = useState(false);

  const submit = event => {
    event.preventDefault();       // nothing is sent anywhere: this is a demo
    event.currentTarget.reset();
    setSent(true);
    shop.say('Thank you. This is a demo, so nothing was sent.');
  };

  return (
    <div className="page narrow">
      <p className="kick">Dollar $ign · Maison</p>
      <h1>Contact</h1>
      <p className="lead">Questions about a design, a size or an order? Write to us.</p>

      <form className="contact" onSubmit={submit}>
        <label htmlFor="c-name">Name</label>
        <input id="c-name" name="name" autoComplete="name" required />

        <label htmlFor="c-email">Email</label>
        <input id="c-email" name="email" type="email" autoComplete="email" required />

        <label htmlFor="c-topic">About</label>
        <select id="c-topic" name="topic" defaultValue="Sneakers">
          <option>Sneakers</option>
          <option>Watches</option>
          <option>Sunglasses</option>
          <option>Something else</option>
        </select>

        <label htmlFor="c-message">Message</label>
        <textarea id="c-message" name="message" rows="5" required />

        <button className="solid" type="submit">Send message</button>
        {sent && <p className="note">Thank you. This is a demo site, so your message was not sent.</p>}
      </form>
    </div>
  );
}