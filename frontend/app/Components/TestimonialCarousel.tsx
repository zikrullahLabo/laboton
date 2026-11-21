'use client';

import Image from 'next/image';
import { useState } from 'react';

// Preview copy only. Replace these samples with approved customer testimonials.
const testimonials = [
  [
    { quote: 'Finding the right equipment should feel this straightforward. Clear details and a well-organized collection make all the difference.', role: 'Laboratory manager', organization: 'Research laboratory', initials: 'LM' },
    { quote: 'From everyday essentials to our next instrument, it is helpful to see everything in one place and prepare a single enquiry.', role: 'Procurement specialist', organization: 'Education & institutions', initials: 'PS' },
    { quote: 'The product information makes it easy to compare our options and put together a more considered laboratory setup.', role: 'Independent researcher', organization: 'Scientific research', initials: 'IR' },
  ],
  [
    { quote: 'A clear equipment list, useful specifications and a simple quote process are exactly what our purchasing workflow needs.', role: 'Purchasing coordinator', organization: 'Institutional purchasing', initials: 'PC' },
    { quote: 'Whether we are planning a new bench or replacing an essential, a focused collection helps us keep our requirements organized.', role: 'Laboratory technician', organization: 'Testing laboratory', initials: 'LT' },
    { quote: 'Being able to explore equipment by category gives our team a practical starting point for the next teaching laboratory.', role: 'Teaching coordinator', organization: 'Science education', initials: 'TC' },
  ],
  [
    { quote: 'It is refreshing to have a purchasing experience that works for a single instrument as well as a larger laboratory requirement.', role: 'Project coordinator', organization: 'Laboratory planning', initials: 'PC' },
    { quote: 'The details matter when choosing equipment. Having the specifications and enquiry options together makes the next step clearer.', role: 'Quality specialist', organization: 'Quality & testing', initials: 'QS' },
    { quote: 'A thoughtful collection and an uncomplicated way to prepare our requirements help keep the focus on the work ahead.', role: 'Research associate', organization: 'Independent laboratory', initials: 'RA' },
  ],
];

export default function TestimonialCarousel() {
  const [page, setPage] = useState(0);
  const move = (direction: number) => setPage(current => (current + direction + testimonials.length) % testimonials.length);

  return <section className="sf-testimonials" aria-label="Sample customer testimonials" aria-roledescription="carousel" onKeyDown={event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
  }}>
    <div className="container section">
      <div className="sf-testimonial-heading"><div><span className="eyebrow"></span><h2>What our customers say.</h2><p>Laboton offers you an extensive variety of essential lab equipment to satisfy your scientific needs. Each of the products are engineered with intelligent design parameters for precision measurement, rapid detection and quality analysis</p></div></div>
      <div id="testimonial-slides" className="sf-testimonial-slides" aria-live="polite" aria-atomic="true">
        <div key={page} className="sf-testimonial-grid" role="group" aria-roledescription="slide" aria-label={`${page + 1} of ${testimonials.length}`}>
          {testimonials[page].map((testimonial, index) => <figure className="sf-testimonial-card" key={`${page}-${index}`}>
            <div className="sf-testimonial-card-top"><span className="sf-quote-mark" aria-hidden="true">“</span><span className="sf-testimonial-stars" aria-label="Sample five-star rating">★★★★★</span></div>
            <blockquote>{testimonial.quote}</blockquote>
            <figcaption><span className="sf-testimonial-avatar" aria-hidden="true"><Image src={index % 2 === 1 ? '/images/testimonials/man-portrait.svg' : '/images/testimonials/woman-portrait.svg'} alt="" width={48} height={48} /></span><div><strong>{testimonial.role}</strong><span>{testimonial.organization}</span></div><span className="sf-testimonial-sample">Sample</span></figcaption>
          </figure>)}
        </div>
      </div>
      <div className="sf-testimonial-bottom"><span>Thoughtful equipment. A more considered experience.</span><nav className="sf-carousel-controls" aria-label="Testimonial pagination">
        <button type="button" className="sf-carousel-arrow" onClick={() => move(-1)} aria-label="Previous testimonials" aria-controls="testimonial-slides">&lt;</button>
        {testimonials.map((_, index) => <button type="button" key={index} className={page === index ? 'is-active' : ''} aria-label={`Show testimonial page ${index + 1}`} aria-current={page === index ? 'page' : undefined} aria-controls="testimonial-slides" onClick={() => setPage(index)}>{index + 1}</button>)}
        <button type="button" className="sf-carousel-arrow" onClick={() => move(1)} aria-label="Next testimonials" aria-controls="testimonial-slides">&gt;</button>
      </nav></div>
    </div>
  </section>;
}
