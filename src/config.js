// Scarlet Stacks: a daily deep-cut trivia climb for Columbus campus life.
// Answers: "Canonical Name|alias|alias". Tiers: 1 = obvious ... 4 = deep cut.
export default {
  slug: 'scarlet-stacks',
  name: 'Scarlet Stacks',
  icon: '📚',
  tagline: 'Daily deep-cut trivia for Columbus campus life',
  launchDate: '2026-12-24',
  dailyCount: 7,
  disclaimer: 'Fan-made game. Not affiliated with, sponsored, or endorsed by The Ohio State University. Place and people names appear only as trivia answers.',
  goalLine: 'Every point climbs you up the Stacks. Reach the roof with 400 points.',
  tierNames: ['Miss', 'Freshman', 'Sophomore', 'Senior', 'Super Senior'],
  tierEmoji: ['⬛', '⬜', '🟨', '🟧', '🟥'],
  ranks: [
    { min: 0, title: 'Lost on the Oval' },
    { min: 100, title: 'Still using the campus map' },
    { min: 200, title: 'Knows the shortcuts' },
    { min: 300, title: 'Tour guide energy' },
    { min: 400, title: 'Top of the Stacks 📚' },
  ],
  colors: { bg: '#f2f2f2', card: '#ffffff', ink: '#1d1d1d', accent: '#ba0c2f', accent2: '#666666', onAccent: '#ffffff', empty: '#e2e2e2' },
  meter: {
    mode: 'climb', goal: 400, unit: 'ft', perPoint: 0.5,
    layers: ['1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F', 'ROOF'].map((label, i) => ({ label, color: i % 2 ? '#8f0a24' : '#ba0c2f' })),
  },
  prompts: [
    {
      id: 'dorms', q: 'Name a residence hall on campus',
      tiers: {
        1: ['Morrill Tower|Morrill', 'Lincoln Tower|Lincoln', 'Taylor Tower|Taylor'],
        2: ['Baker Hall|Baker', 'Park-Stradley Hall|Park Stradley|Park-Stradley', 'Smith-Steeb Hall|Smith Steeb|Smith-Steeb', 'Siebert Hall|Siebert', 'Drackett Tower|Drackett', 'Jones Tower|Jones', 'Scott House|Scott', 'Houston House|Houston', 'Torres House|Torres'],
        3: ['Bradley Hall|Bradley', 'Paterson Hall|Paterson', 'Canfield Hall|Canfield', 'Nosker House|Nosker', 'Mack Hall|Mack', 'Morrison Tower|Morrison', 'Raney House|Raney', 'Busch House|Busch', 'Archer House|Archer', 'Norton House|Norton', 'Blackburn House|Blackburn', 'Halloran House|Halloran', 'Haverfield House|Haverfield'],
        4: ['Bowen House|Bowen', 'Fechko House|Fechko', 'Neil Building', 'Lawrence Tower|Lawrence', 'Barrett House|Barrett'],
      },
    },
    {
      id: 'libraries', q: 'Name a campus library',
      tiers: {
        1: ['Thompson Library|Thompson|Thompson Memorial Library'],
        2: ['18th Avenue Library|18th Ave Library|18th Avenue|18th ave', 'Health Sciences Library|Prior Health Sciences Library|Prior Library', 'Moritz Law Library|Law Library', 'Fine Arts Library'],
        3: ['Billy Ireland Cartoon Library|Billy Ireland|Cartoon Library|Billy Ireland Cartoon Library and Museum', 'Veterinary Medicine Library|Vet Med Library', 'Music and Dance Library|Music Library', 'Orton Geological Library|Geology Library', 'Knowlton Architecture Library|Architecture Library', 'Byrd Polar Archive|Byrd Polar|Byrd Polar and Climate Research Center'],
        4: ['Hilandar Research Library|Hilandar', 'Rare Books and Manuscripts Library|Rare Books Library|Rare Books', 'Thompson Reading Room|Grand Reading Room', 'Lawrence and Lee Theatre Research Institute|Theatre Research Institute'],
      },
    },
    {
      id: 'buildings', q: 'Name a campus building or landmark',
      tiers: {
        1: ['Ohio Stadium|The Shoe|Horseshoe', 'Ohio Union|The Union|Union', 'Mirror Lake', 'The Oval|Oval'],
        2: ['Orton Hall|Orton', 'RPAC|Recreation and Physical Activity Center', 'Wexner Center for the Arts|Wexner Center|Wex', 'Knowlton Hall|Knowlton', 'Pomerene Hall|Pomerene', 'Hayes Hall|Hayes', 'Dreese Laboratories|Dreese Labs|Dreese', 'Scott Laboratory|Scott Lab', 'Smith Laboratory|Smith Lab', 'Schottenstein Center|The Schott|Schott', 'Jesse Owens Memorial Stadium|Jesse Owens Stadium'],
        3: ['Hitchcock Hall|Hitchcock', 'Caldwell Laboratory|Caldwell Lab|Caldwell', 'Enarson Hall|Enarson', 'Mendenhall Laboratory|Mendenhall Lab|Mendenhall', 'Bricker Hall|Bricker', 'Derby Hall|Derby', 'Page Hall|Page', 'Sullivant Hall|Sullivant', 'University Hall|U Hall', 'Hagerty Hall|Hagerty', 'Mershon Auditorium|Mershon', 'Hale Hall|Hale', 'Independence Hall|Independence'],
        4: ['Cockins Hall|Cockins', 'Lazenby Hall|Lazenby', 'Jennings Hall|Jennings', 'Postle Hall|Postle', 'Koffolt Laboratories|Koffolt', 'Fontana Laboratories|Fontana', 'Converse Hall|Converse', 'Celeste Laboratory|Celeste Lab', 'Kottman Hall|Kottman', 'Howlett Hall|Howlett'],
      },
    },
    {
      id: 'neighborhoods', q: 'Name a Columbus neighborhood or nearby suburb',
      tiers: {
        1: ['Short North', 'German Village', 'Downtown', 'Campus|University District'],
        2: ['Clintonville', 'Victorian Village', 'Italian Village', 'Arena District', 'Brewery District', 'Grandview|Grandview Heights', 'Upper Arlington', 'Dublin', 'Worthington', 'Bexley', 'Westerville', 'Easton'],
        3: ['Franklinton', 'Olde Towne East|Old Towne East', 'Harrison West', 'Merion Village', 'Old North', 'Weinland Park', 'Hilltop', 'Linden', 'Schumacher Place', 'Gahanna', 'Hilliard', 'Whitehall', 'Grove City', 'Reynoldsburg'],
        4: ['Milo-Grogan|Milo Grogan', 'King-Lincoln Bronzeville|King Lincoln|Bronzeville', 'Driving Park', 'Hungarian Village', 'Glen Echo', 'Marble Cliff', 'Southern Orchards', 'Near East Side|Near East', 'Iuka Ravine|Iuka', 'Necko|Northeast Campus|Northwood Park'],
      },
    },
    {
      id: 'food', q: 'Name a Columbus food spot or local chain',
      tiers: {
        1: ['Buckeye Donuts', "Raising Cane's|Raising Canes|Canes", "Jeni's Splendid Ice Creams|Jenis|Jeni's", 'Chipotle', "Donatos|Donatos Pizza"],
        2: ["Mikey's Late Night Slice|Mikeys Late Night Slice|Mikeys|Late Night Slice", "Hound Dog's Pizza|Hound Dogs|Hound Dog's", 'Condado Tacos|Condado', 'Fusian', "Schmidt's Sausage Haus|Schmidt's|Schmidts", 'North Market', "Graeter's|Graeters", "Charleys Philly Steaks|Charleys", 'White Castle'],
        3: ['Thurman Cafe|Thurman Café|Thurman', "Katzinger's Delicatessen|Katzingers|Katzinger's", 'Hot Chicken Takeover', "Dirty Frank's Hot Dog Palace|Dirty Franks|Dirty Frank's", 'Lavash Cafe|Lavash', "Tommy's Pizza|Tommys Pizza", "Adriatico's|Adriaticos", 'Blue Danube', "Bob Evans|Bob Evans Restaurant", "Wendy's|Wendys"],
        4: ['Mazah Mediterranean Eatery|Mazah', 'The Bexley Pub|Bexley Pub', "Johnson's Real Ice Cream|Johnsons Real Ice Cream", 'Rubino\'s Pizza|Rubinos', 'Ange\'s Pizza|Anges Pizza', 'Gallo\'s Tap Room|Gallos', 'Momo Ghar', 'Service Bar', 'Lindey\'s|Lindeys'],
      },
    },
    {
      id: 'majors', q: 'Name a major you can study here',
      tiers: {
        1: ['Engineering', 'Business|Business Administration', 'Nursing', 'Psychology', 'Biology'],
        2: ['Computer Science and Engineering|Computer Science|CSE|CS', 'Neuroscience', 'Finance', 'Communication|Communications', 'Political Science|Poli Sci', 'Economics|Econ', 'Public Health', 'Mechanical Engineering', 'Accounting', 'Marketing', 'Biomedical Engineering', 'Chemistry', 'Data Analytics', 'Pharmacy|Pharmaceutical Sciences'],
        3: ['Actuarial Science', 'Food Science and Technology|Food Science', 'Landscape Architecture', 'Industrial Design', 'Zoology', 'Animal Sciences|Animal Science', 'Astronomy and Astrophysics|Astronomy|Astrophysics', 'Sport Industry', 'Strategic Communication', 'Forestry Fisheries and Wildlife', 'Aviation', 'Linguistics', 'Agricultural Systems Management', 'Architecture'],
        4: ['Welding Engineering|Welding', 'Turfgrass Science|Turfgrass', 'Moving Image Production', 'Medieval and Renaissance Studies', 'Music Performance|Music', 'Arabic', 'Japanese', 'Modern Greek', 'Folklore', 'Dance', 'Construction Systems Management'],
      },
    },
    {
      id: 'traditions', q: 'Name a campus or game-day tradition',
      tiers: {
        1: ['Script Ohio', 'Carmen Ohio', 'O-H-I-O chant|OHIO chant|O H I O|OH IO'],
        2: ['Dotting the i|Dot the i|i dotter', 'Buckeye leaf helmet stickers|helmet stickers|buckeye leaves', 'Gold Pants|Gold Pants charm', 'Hang On Sloopy|Sloopy', 'Mirror Lake Jump|Jumping in Mirror Lake', 'Beat Michigan Week|Michigan Week|Hate Week', 'Senior Tackle'],
        3: ['Skull Session', 'Victory Bell', 'Buckeye Grove', 'Across the Field', 'Band ramp entrance|Ramp entrance|the ramp', 'Tunnel of Pride'],
        4: ['Illibuck Trophy|Illibuck', 'Orton Hall chimes|Orton chimes', 'Block O student section|Block O', 'Buckeye Battle Cry', 'Senior Class Gift'],
      },
    },
    {
      id: 'alumni', q: 'Name a famous person who attended this university',
      tiers: {
        1: ['Jack Nicklaus|Nicklaus', 'Jesse Owens|Owens', 'Archie Griffin'],
        2: ['John Havlicek|Havlicek', 'Jerry Lucas', 'Eddie George', 'Ezekiel Elliott|Zeke Elliott', 'C.J. Stroud|CJ Stroud', 'Joe Burrow|Burrow', 'Bob Knight|Bobby Knight', 'Les Wexner|Leslie Wexner', 'Chris Olave', 'Garrett Wilson'],
        3: ['R.L. Stine|RL Stine', 'James Thurber|Thurber', 'Roy Lichtenstein|Lichtenstein', 'Patricia Heaton', 'Richard Lewis', 'Troy Smith', 'Katie Smith', 'Chris Spielman', 'Mike Vrabel', 'Michael Redd', 'Nick Bosa', 'Joey Bosa'],
        4: ['Paul Warfield', 'Frank Stanton', 'Clark Kellogg', 'Jon Diebler'],
      },
    },
    {
      id: 'columbus', q: 'Name a Columbus attraction',
      tiers: {
        1: ['Columbus Zoo and Aquarium|Columbus Zoo|The Zoo', 'COSI|Center of Science and Industry', 'Short North Arts District', 'Easton Town Center|Easton'],
        2: ['Franklin Park Conservatory|Franklin Park', 'Scioto Mile', 'Ohio Statehouse|Statehouse', 'Nationwide Arena', 'Columbus Museum of Art', 'Lower.com Field|Lower com Field|Crew Stadium', 'Huntington Park', 'Schiller Park', 'Gallery Hop', 'Polaris Fashion Place|Polaris'],
        3: ['The Book Loft|Book Loft', 'Topiary Park|Topiary Garden', 'Field of Corn|Dublin corn|Corn field statues', 'LeVeque Tower|Leveque', 'Goodale Park', 'Scioto Audubon Metro Park|Scioto Audubon', 'Columbus Commons', 'Park of Roses', 'Newport Music Hall|Newport', 'Express Live|KEMBA Live'],
        4: ['Ohio History Center', 'Thurber House', 'Hayden Falls', 'Glen Echo Ravine', 'Kelton House', 'National Veterans Memorial and Museum|Veterans Memorial', 'Billy Ireland Cartoon Museum', 'Santa Maria replica|Santa Maria'],
      },
    },
    {
      id: 'sports', q: 'Name a varsity sport at this school',
      tiers: {
        1: ['Football', 'Basketball|Mens Basketball|Womens Basketball', 'Baseball'],
        2: ['Ice Hockey|Hockey', 'Wrestling', 'Volleyball', 'Soccer', 'Softball', 'Lacrosse', 'Swimming|Swimming and Diving', 'Track and Field|Track', 'Golf', 'Tennis', 'Gymnastics'],
        3: ['Field Hockey', 'Rowing|Crew', 'Cross Country', 'Fencing', 'Diving'],
        4: ['Pistol', 'Rifle', 'Synchronized Swimming|Artistic Swimming'],
      },
    },
    {
      id: 'streets', q: 'Name a street near campus',
      tiers: {
        1: ['High Street|High St|N High', 'Lane Avenue|Lane Ave|Lane', 'Woodruff Avenue|Woodruff'],
        2: ['15th Avenue|15th Ave|15th', 'Neil Avenue|Neil Ave|Neil', 'College Road|College Rd', 'King Avenue|King Ave', 'Indianola Avenue|Indianola', 'Chittenden Avenue|Chittenden', '18th Avenue|18th Ave', '11th Avenue|11th Ave', 'Summit Street|Summit St|Summit'],
        3: ['Tuttle Park Place|Tuttle', 'Frambes Avenue|Frambes', 'Waldeck Avenue|Waldeck', 'Norwich Avenue|Norwich', 'Northwood Avenue|Northwood', 'Ackerman Road|Ackerman', 'Kenny Road|Kenny', 'Herrick Drive|Herrick', 'Fourth Street|4th Street|4th St', 'Olentangy River Road|Olentangy River Rd'],
        4: ['Pearl Alley|Pearl', 'Annie and John Glenn Avenue|John Glenn Avenue|Annie and John Glenn', 'Iuka Avenue|Iuka Ave', 'Cannon Drive|Cannon Dr', 'Fyffe Road|Fyffe'],
      },
    },
  ],
}
