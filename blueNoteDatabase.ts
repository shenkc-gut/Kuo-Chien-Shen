export interface BlueNoteRecord {
  catalogNumber: string;
  title: string;
  artist: string;
  year: string;
  tracks: string;
  musicians: string;
}

export const blueNoteDatabase: Record<string, BlueNoteRecord> = {
  'BLP 1501': {
    catalogNumber: 'BLP 1501',
    title: 'Miles Davis Volume 1',
    artist: 'Miles Davis',
    year: '1956',
    tracks: "Tempus Fugit, Kelo, Enigma, Ray's Idea, How Deep Is The Ocean, C.T.A., Dear Old Stockholm, Chance It, Yesterdays, Donna, C.T.A., Would'n You",
    musicians: "Miles Davis, Jay Jay Johnson, Jimmy Heath, Jackie McLean, Gil Coggins, Oscar Pettiford, Percy Heath, Art Blakey, Kenny Clarke"
  },
  'BLP 1502': {
    catalogNumber: 'BLP 1502',
    title: 'Miles Davis Volume 2',
    artist: 'Miles Davis',
    year: '1956',
    tracks: "Take Off, Weirdo, Wouldn't You, I Waited For You, Ray's Idea, Donna, Well You Needn't, The Leap, Lazy Susan, Tempus Fugit, It Never Entered My Mind",
    musicians: "Miles Davis, Jay Jay Johnson, Jimmy Heath, Jackie McLean, Gil Coggins, Hoarce Silver, Oscar Pettiford, Percy Heath, Art Blakey, Kenny Clarke"
  },
  'BLP 1503': {
    catalogNumber: 'BLP 1503',
    title: 'The Amazing Bud Powell, Vol. 1',
    artist: 'Bud Powell',
    year: '1955',
    tracks: "Un Poco Loco (1st Take), Un Poco Loco (2nd Take), Un Poco Loco, Dance Of The Infidels, 52nd St. Theme, It Could Happen To You (Alternate Master), A Night In Tunisia, A Night In Tunisia (Alternate Master), Wail, Ornithology, Bouncing With Bud, Parisian Thoroughfare",
    musicians: "Bud Powell, Fats Navarro, Sonny Rollins, Curly Russell, Tommy Potter, Max Roach, Roy Haynes"
  },
  'BLP 1504': {
    catalogNumber: 'BLP 1504',
    title: 'The Amazing Bud Powell, Vol. 2',
    artist: 'Bud Powell',
    year: '1955',
    tracks: "Reets And I, Autumn In New York, I Want To Be Happy, It Could Happen To You, Sure Thing, Polka Dots And Moonbeams, Glass Enclosure, Collard Greens And Black Eyed Peas, Over The Rainbow, Audrey, You Go To My Head, Ornithology (Alternate Master)",
    musicians: "Bud Powell, Curly Russell, George Duvivier, Tommy Potter, Arthur Taylor, Max Roach, Roy Haynes"
  },
  'BLP 1505': {
    catalogNumber: 'BLP 1505',
    title: 'The Eminent Jay Jay Johnson Volume 1',
    artist: 'Jay Jay Johnson',
    year: '1956',
    tracks: "Turnpike, Lover Man, Get Happy, Sketch 1, Capri, Jay, Old Devil Moon, It's You Or No One, Too Marvelous For Words, Coffee Pot",
    musicians: "Jay Jay Johnson, Clifford Brown, Jimmy Heath, John Lewis, Wynton Kelly, Charlie Mingus, Percy Heath, Kenny Clarke, Sabu"
  },
  'BLP 1506': {
    catalogNumber: 'BLP 1506',
    title: 'The Eminent Jay Jay Johnson Volume 2',
    artist: 'J. J. Johnson',
    year: '1956',
    tracks: "\"Daylie\" Double, Pennies From Heaven, You're Mine You, Turnpike (Alternate Master), It Could Happen To You, Groovin', Portrait Of Jennie, Viscosity, Time After Time, Capri (Alternate Master)",
    musicians: "Jay Jay Johnson, Clifford Brown, Jimmy Heath, Hank Mobley, Horace Silver, John Lewis, Wynton Kelly, Charlie Mingus, Paul Chambers, Percy Heath, Kenny Clarke, Sabu"
  },
  'BLP 1507': {
    catalogNumber: 'BLP 1507',
    title: 'At the Cafe Bohemia, Vol. 1',
    artist: 'Art Blakey and the Jazz Messengers',
    year: '1956',
    tracks: "Soft Winds, The Theme, Minor's Holiday, Alone Together, Prince Albert",
    musicians: "Art Blakey, Kenny Dorham, Hank Mobley, Horace Silver, Doug Watkins"
  },
  'BLP 1508': {
    catalogNumber: 'BLP 1508',
    title: 'At the Cafe Bohemia, Vol. 2',
    artist: 'Art Blakey and the Jazz Messengers',
    year: '1956',
    tracks: "Sportin' Crowd, Like Someone In Love, Yesterdays, Avila And Tequila, I Waited For You",
    musicians: "Art Blakey, Kenny Dorham, Hank Mobley, Horace Silver, Doug Watkins"
  },
  'BLP 1509': {
    catalogNumber: 'BLP 1509',
    title: 'Milt Jackson and the Thelonious Monk Quintet',
    artist: 'Milt Jackson',
    year: '1956',
    tracks: "Lillie, Tahiti, What's New, Bags' Groove, On The Scene, Willow Weep For Me, Criss Cross, Eronel, Mysterioso (Alternate Master), Evidence, Lillie (Alternate Master), Four In One",
    musicians: "Milt Jackson, Thelonious Monk, Lou Donaldson, Sahib Shihab, John Lewis, Al McKibbon, John Simmons, Percy Heath, Art Blakey, Kenny Clarke, Shadow Wilson"
  },
  'BLP 1510': {
    catalogNumber: 'BLP 1510',
    title: 'Genius of Modern Music, Volume 1',
    artist: 'Thelonious Monk',
    year: '1956',
    tracks: "'Round Midnight, Off Minor, Ruby My Dear, I Mean You, April In Paris, In Walked Bud, Thelonious, Epistrophy, Misterioso, Well You Needn't, Introspection, Humph",
    musicians: "Thelonious Monk, George Taitt, Idrees Sulieman, Billy Smith, Sahib Shihab, Danny Quebec West, Milt Jackson, Robert Paige, Gene Ramey, John Simmons, Art Blakey, Shadow Wilson"
  },
  'BLP 1511': {
    catalogNumber: 'BLP 1511',
    title: 'Genius of Modern Music, Volume 2',
    artist: 'Thelonious Monk',
    year: '1956',
    tracks: "Carolina Moon, Hornin' In, Skippy, Let's Cool One, Suburban Eyes, Evonce, Straight No Chaser, Four In One, Nice Work, Monk's Mood, Who Knows, Ask Me Now",
    musicians: "Thelonious Monk, George Tait, Idrees Suliman, Kenny Dorham, Billy Smith, Lucky Thompson, Danny Quebec West, Lou Donaldson, Sahib Shihab, Milt Jackson, Al McKibbon, Robert Paige, Gene Ramey, Nelson Boyd, Art Blakey, Max Roach"
  }
};
