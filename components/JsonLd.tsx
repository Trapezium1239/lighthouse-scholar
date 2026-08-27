const organizationSchema = {
  "@context": "https://schema.org",
  "@type": ["EducationalOrganization", "LocalBusiness"],
  "@id": "https://lighthouseintelacademy.com/#organization",
  name: "Lighthouse Intel Academy",
  alternateName: "Lighthouse Scholar",
  url: "https://lighthouseintelacademy.com",
  telephone: "+2348162079136",
  email: "lighthouseintelacademy@gmail.com",
  image: "https://lighthouseintelacademy.com/icons/icon-512.png",
  description:
    "Practical ICT, computer, graphic design, video editing, AI tools, web development and data analysis (SPSS) training academy in Ibadan, Nigeria.",
  slogan: "Transforming the World, One Byte at a Time",
  foundingDate: "2024",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Behind Danax, Adamasingba, Mokola",
    addressLocality: "Ibadan",
    addressRegion: "Oyo State",
    addressCountry: "NG",
  },
  areaServed: {
    "@type": "City",
    name: "Ibadan",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 7.38,
    longitude: 3.9,
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Training Courses",
    itemListElement: [
      {
        "@type": "Offer",
        name: "Basic Class",
        description: "Computer fundamentals, typing, MS Word, PowerPoint, Excel and file management in 8 weeks.",
        price: "15000",
        priceCurrency: "NGN",
      },
      {
        "@type": "Offer",
        name: "Master Class",
        description: "Graphic design, video editing, AI tools, prompt engineering and AI image generation in 12 weeks.",
        price: "20000",
        priceCurrency: "NGN",
      },
      {
        "@type": "Offer",
        name: "Professional Class",
        description: "Web development, advanced video editing, research methods, SPSS and data analysis in 16 weeks.",
        price: "30000",
        priceCurrency: "NGN",
      },
    ],
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://lighthouseintelacademy.com/#website",
  url: "https://lighthouseintelacademy.com",
  name: "Lighthouse Intel Academy",
  description: "Practical tech training in Ibadan, Nigeria — ICT, design, AI and data skills.",
  publisher: { "@id": "https://lighthouseintelacademy.com/#organization" },
  inLanguage: "en-NG",
};

export function JsonLd() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
    </>
  );
}
