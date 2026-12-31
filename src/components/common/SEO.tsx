import React, { useEffect } from 'react';

export interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: string;
  jsonLd?: Record<string, any> | Record<string, any>[];
}

export const SEO: React.FC<SEOProps> = ({
  title = 'Supreme Public School — Inspiring Minds. Shaping Futures.',
  description = 'Official digital platform of Supreme Public School, Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan. Leading educational institution offering Nursery to Matriculation, modern STEM academics, character building, and digital school management.',
  keywords = 'Supreme Public School, SPS Pasrur, Freoz Kay Nagra, Supreme Public School Sialkot, Best School in Pasrur, Admissions Sialkot, School ERP Pasrur, Quality Education Pakistan, Primary School Pasrur, High School Pasrur',
  canonicalUrl = 'https://www.supremepublicschool.online/',
  ogImage = 'https://www.supremepublicschool.online/logo.jpg',
  ogType = 'website',
  jsonLd
}) => {
  useEffect(() => {
    // 1. Set Title
    document.title = title;

    // Helper to set meta tag by name or property
    const setMeta = (selector: string, attr: string, value: string) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        if (selector.startsWith('meta[name=')) {
          const nameValue = selector.match(/name="([^"]+)"/)?.[1];
          if (nameValue) element.setAttribute('name', nameValue);
        } else if (selector.startsWith('meta[property=')) {
          const propValue = selector.match(/property="([^"]+)"/)?.[1];
          if (propValue) element.setAttribute('property', propValue);
        }
        document.head.appendChild(element);
      }
      element.setAttribute(attr, value);
    };

    // 2. Primary Meta Tags
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[name="title"]', 'content', title);
    setMeta('meta[name="keywords"]', 'content', keywords);

    // 3. OpenGraph Social Share Meta Tags
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:type"]', 'content', ogType);
    setMeta('meta[property="og:image"]', 'content', ogImage);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl || window.location.href);

    // 4. Twitter Cards
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', ogImage);

    // 5. Canonical Link
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl || window.location.href);

    // 6. Dynamic Structured Data JSON-LD Script Injection
    let scriptTag = document.getElementById('dynamic-page-jsonld') as HTMLScriptElement;
    if (jsonLd) {
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = 'dynamic-page-jsonld';
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.text = JSON.stringify(jsonLd);
    } else if (scriptTag) {
      scriptTag.remove();
    }
  }, [title, description, keywords, canonicalUrl, ogImage, ogType, jsonLd]);

  return null;
};
