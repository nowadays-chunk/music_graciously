import React from 'react';
import Head from 'next/head';
import SightReadingStudio from '../../components/music-platform/SightReadingStudio';

export default function SightReadingPage() {
  return (
    <>
      <Head>
        <title>Sight-reading Studio | Music Graciously</title>
        <meta name="description" content="Interactive note-reading and rhythm exercises for eight instruments." />
      </Head>
      <SightReadingStudio />
    </>
  );
}
