/**
 * THE PRIMER — ENHANCED MULTI-REALM CURRICULUM DATABASE
 * Rich multi-level curriculum across Reading, Phonics, Writing, and Mathematics.
 */

export const CURRICULUM = {
  // ==========================================
  // 1. READING & PHONICS REALM
  // ==========================================
  reading: {
    levels: [
      {
        id: 'read_cvc_1',
        title: 'Level 1: Short Vowel Alchemy (CVC)',
        sublevel: 'Foundation Phonics',
        description: 'Blend initial consonant, short vowel, and final sound.',
        words: [
          { word: 'SUN', phonemes: ['S', 'U', 'N'], emoji: '☀️', hint: 'The bright star that lights our day', syllables: ['SUN'] },
          { word: 'CAT', phonemes: ['C', 'A', 'T'], emoji: '🐱', hint: 'A soft furry friend that purrs', syllables: ['CAT'] },
          { word: 'FOX', phonemes: ['F', 'O', 'X'], emoji: '🦊', hint: 'A clever forest animal with a bushy tail', syllables: ['FOX'] },
          { word: 'BUG', phonemes: ['B', 'U', 'G'], emoji: '🐞', hint: 'A tiny spotted crawler on a leaf', syllables: ['BUG'] },
          { word: 'MAP', phonemes: ['M', 'A', 'P'], emoji: '🗺️', hint: 'Shows secret paths of the world', syllables: ['MAP'] },
          { word: 'GEM', phonemes: ['G', 'E', 'M'], emoji: '💎', hint: 'A sparkling crystal from the mountain', syllables: ['GEM'] },
          { word: 'BAT', phonemes: ['B', 'A', 'T'], emoji: '🦇', hint: 'A night-flying creature with velvet wings', syllables: ['BAT'] },
          { word: 'PIG', phonemes: ['P', 'I', 'G'], emoji: '🐷', hint: 'A cheerful pink farm friend with a curly tail', syllables: ['PIG'] },
          { word: 'HEN', phonemes: ['H', 'E', 'N'], emoji: '🐔', hint: 'A farm bird who lays warm eggs', syllables: ['HEN'] },
          { word: 'DOG', phonemes: ['D', 'O', 'G'], emoji: '🐶', hint: 'A loyal friend who wags its tail', syllables: ['DOG'] },
          { word: 'CUP', phonemes: ['C', 'U', 'P'], emoji: '☕', hint: 'Holds a warm drink for sipping', syllables: ['CUP'] },
          { word: 'WEB', phonemes: ['W', 'E', 'B'], emoji: '🕸️', hint: 'A silky net woven by a spider', syllables: ['WEB'] },
          { word: 'JAM', phonemes: ['J', 'A', 'M'], emoji: '🍓', hint: 'Sweet fruity spread for toast', syllables: ['JAM'] },
          { word: 'ZIP', phonemes: ['Z', 'I', 'P'], emoji: '🤐', hint: 'Pull it up to close your jacket', syllables: ['ZIP'] }
        ]
      },
      {
        id: 'read_blends_2',
        title: 'Level 2: Elemental Blends & Digraphs',
        sublevel: 'Consonant Harmony',
        description: 'Master combined sounds like ST, SH, CH, CL, and FR.',
        words: [
          { word: 'STAR', phonemes: ['ST', 'A', 'R'], emoji: '⭐', hint: 'A shining diamond in the night sky', syllables: ['STAR'] },
          { word: 'SHIP', phonemes: ['SH', 'I', 'P'], emoji: '⛵', hint: 'Sails across the ocean waves', syllables: ['SHIP'] },
          { word: 'FROG', phonemes: ['FR', 'O', 'G'], emoji: '🐸', hint: 'Hops from lily pad to lily pad', syllables: ['FROG'] },
          { word: 'DRUM', phonemes: ['DR', 'U', 'M'], emoji: '🥁', hint: 'Beats a rhythm in the royal hall', syllables: ['DRUM'] },
          { word: 'CRAB', phonemes: ['CR', 'A', 'B'], emoji: '🦀', hint: 'Scuttles across the sandy beach', syllables: ['CRAB'] },
          { word: 'MOON', phonemes: ['M', 'OO', 'N'], emoji: '🌙', hint: 'Glows softly in the midnight sky', syllables: ['MOON'] },
          { word: 'CHIN', phonemes: ['CH', 'I', 'N'], emoji: '😊', hint: 'The part of your face below your mouth', syllables: ['CHIN'] },
          { word: 'FLAG', phonemes: ['FL', 'A', 'G'], emoji: '🚩', hint: 'Waves proudly at the top of a pole', syllables: ['FLAG'] },
          { word: 'SWIM', phonemes: ['SW', 'I', 'M'], emoji: '🏊', hint: 'Gliding through cool blue water', syllables: ['SWIM'] },
          { word: 'TREE', phonemes: ['TR', 'EE'], emoji: '🌳', hint: 'Tall and leafy, it gives us shade', syllables: ['TREE'] },
          { word: 'FISH', phonemes: ['F', 'I', 'SH'], emoji: '🐠', hint: 'Swims and sparkles under the sea', syllables: ['FISH'] },
          { word: 'CLOCK', phonemes: ['CL', 'O', 'CK'], emoji: '🕰️', hint: 'Its hands tell us the time', syllables: ['CLOCK'] }
        ]
      },
      {
        id: 'read_magic_e_3',
        title: 'Level 3: Magic E & Long Vowels',
        sublevel: 'Vowel Enchantments',
        description: 'Silent E transforms short vowels into their strong names.',
        // Phonemes are the real letters (incl. the silent E) so the gems a
        // child places always spell the target word exactly.
        words: [
          { word: 'CAKE', phonemes: ['C', 'A', 'K', 'E'], emoji: '🎂', hint: 'A sweet dessert baked for celebrations — the silent E makes A say its name', syllables: ['CAKE'] },
          { word: 'KITE', phonemes: ['K', 'I', 'T', 'E'], emoji: '🪁', hint: 'Soars high dancing on the wind — the silent E makes I say its name', syllables: ['KITE'] },
          { word: 'ROSE', phonemes: ['R', 'O', 'S', 'E'], emoji: '🌹', hint: 'A fragrant crimson garden flower — the silent E makes O say its name', syllables: ['ROSE'] },
          { word: 'CUBE', phonemes: ['C', 'U', 'B', 'E'], emoji: '🧊', hint: 'A 3D block with six equal square faces — the silent E makes U say its name', syllables: ['CUBE'] },
          { word: 'HOME', phonemes: ['H', 'O', 'M', 'E'], emoji: '🏠', hint: 'The cosy place where your family lives', syllables: ['HOME'] },
          { word: 'BIKE', phonemes: ['B', 'I', 'K', 'E'], emoji: '🚲', hint: 'Two wheels, pedals, and a bell that rings', syllables: ['BIKE'] },
          { word: 'GATE', phonemes: ['G', 'A', 'T', 'E'], emoji: '🚪', hint: 'Swing it open to enter the garden', syllables: ['GATE'] },
          { word: 'TUBE', phonemes: ['T', 'U', 'B', 'E'], emoji: '🧪', hint: 'A long hollow pipe or container', syllables: ['TUBE'] }
        ]
      },
      {
        id: 'read_vowel_teams_4',
        title: 'Level 4: Vowel Teams & Longer Words',
        sublevel: 'Two-Syllable Quests',
        description: 'Vowel pairs team up (AI, OA, IGH), then words grow to two syllables.',
        words: [
          { word: 'RAIN', phonemes: ['R', 'AI', 'N'], emoji: '🌧️', hint: 'Drops that fall from grey clouds — AI says "ay"', syllables: ['RAIN'] },
          { word: 'BOAT', phonemes: ['B', 'OA', 'T'], emoji: '⛵', hint: 'Floats and sails across the water — OA says "oh"', syllables: ['BOAT'] },
          { word: 'LIGHT', phonemes: ['L', 'IGH', 'T'], emoji: '💡', hint: 'It chases away the dark — IGH says "eye"', syllables: ['LIGHT'] },
          { word: 'NIGHT', phonemes: ['N', 'IGH', 'T'], emoji: '🌃', hint: 'When the stars come out to play', syllables: ['NIGHT'] },
          { word: 'SUNSET', phonemes: ['S', 'U', 'N', 'S', 'E', 'T'], emoji: '🌇', hint: 'When the sun paints the sky orange — SUN + SET', syllables: ['SUN', 'SET'] },
          { word: 'PICNIC', phonemes: ['P', 'I', 'C', 'N', 'I', 'C'], emoji: '🧺', hint: 'Eating lunch outside on a blanket — PIC + NIC', syllables: ['PIC', 'NIC'] },
          { word: 'TIGER', phonemes: ['T', 'I', 'G', 'E', 'R'], emoji: '🐯', hint: 'A big striped cat of the jungle — TI + GER', syllables: ['TI', 'GER'] },
          { word: 'ROCKET', phonemes: ['R', 'O', 'C', 'K', 'E', 'T'], emoji: '🚀', hint: 'Blasts off to visit the stars — ROCK + ET', syllables: ['ROCK', 'ET'] }
        ]
      }
    ],
    stories: [
      {
        id: 'story_star_dragon',
        title: 'The Starlight Dragon',
        theme: 'Dragons & Space',
        illustration: '🐉✨',
        caption: 'Pip the dragon watching celestial stars tumble into the silver lake.',
        pages: [
          {
            text: 'High upon the velvet mountain, little Pip the dragon saw a bright golden star fall into the lake.',
            words: ['High', 'upon', 'the', 'velvet', 'mountain,', 'little', 'Pip', 'the', 'dragon', 'saw', 'a', 'bright', 'golden', 'star', 'fall', 'into', 'the', 'lake.'],
            focusWords: ['dragon', 'star', 'bright', 'golden'],
            question: 'Where did the golden star fall?',
            options: ['Into the lake', 'On a treetop', 'Behind a castle'],
            correctIndex: 0
          },
          {
            text: 'Pip leaped into the cool blue water with a gentle splash and found the glowing star resting on a silver rock.',
            words: ['Pip', 'leaped', 'into', 'the', 'cool', 'blue', 'water', 'with', 'a', 'gentle', 'splash', 'and', 'found', 'the', 'glowing', 'star', 'resting', 'on', 'a', 'silver', 'rock.'],
            focusWords: ['water', 'splash', 'glowing', 'silver'],
            question: 'What was the star resting on?',
            options: ['A green shell', 'A silver rock', 'A pirate ship'],
            correctIndex: 1
          },
          {
            text: 'The star gently spoke: "Thank you, Pip! Whenever you look up at night, I will shine a beacon just for you."',
            words: ['The', 'star', 'gently', 'spoke:', '"Thank', 'you,', 'Pip!', 'Whenever', 'you', 'look', 'up', 'at', 'night,', 'I', 'will', 'shine', 'a', 'beacon', 'just', 'for', 'you."'],
            focusWords: ['gently', 'beacon', 'shine', 'night'],
            question: 'What did the star promise to shine?',
            options: ['A flashlight', 'A rainbow beam', 'A beacon just for Pip'],
            correctIndex: 2
          }
        ]
      },
      {
        id: 'story_space_rover',
        title: 'Rover Pip on the Moon',
        theme: 'Space & Robots',
        illustration: '🚀🌕',
        caption: 'Rover Pip rolling across the gleaming lunar craters.',
        pages: [
          {
            text: 'Rover Pip landed on the silver moon and sent a cheerful beep across the starry cosmos.',
            words: ['Rover', 'Pip', 'landed', 'on', 'the', 'silver', 'moon', 'and', 'sent', 'a', 'cheerful', 'beep', 'across', 'the', 'starry', 'cosmos.'],
            focusWords: ['moon', 'silver', 'landed', 'cheerful'],
            question: 'Who did Rover Pip send a beep to?',
            options: ['Across the starry cosmos', 'To Mars', 'To the sun'],
            correctIndex: 0
          },
          {
            text: 'Deep inside a crystal crater, Rover Pip discovered glowing space geodes that sparkled with warm purple light.',
            words: ['Deep', 'inside', 'a', 'crystal', 'crater,', 'Rover', 'Pip', 'discovered', 'glowing', 'space', 'geodes', 'that', 'sparkled', 'with', 'warm', 'purple', 'light.'],
            focusWords: ['crystal', 'crater', 'discovered', 'sparkled'],
            question: 'What did Rover Pip find in the crater?',
            options: ['A sand castle', 'A space apple', 'Glowing space geodes'],
            correctIndex: 2
          }
        ]
      },
      {
        id: 'story_deep_sea',
        title: 'The Deep Sea Pearl of Lumina',
        theme: 'Deep Ocean',
        illustration: '🐬🌊',
        caption: 'Lumina the playful dolphin gliding through the radiant coral gardens.',
        pages: [
          {
            text: 'Lumina the dolphin dove down into the coral gardens where bioluminescent jellyfish floated like gentle lanterns.',
            words: ['Lumina', 'the', 'dolphin', 'dove', 'down', 'into', 'the', 'coral', 'gardens', 'where', 'bioluminescent', 'jellyfish', 'floated', 'like', 'gentle', 'lanterns.'],
            focusWords: ['dolphin', 'coral', 'gardens', 'lanterns'],
            question: 'What floated like gentle lanterns?',
            options: ['Bioluminescent jellyfish', 'Gold coins', 'Sea anemones'],
            correctIndex: 0
          },
          {
            text: 'At the bottom of the reef, a giant clam opened slowly to share the singing Pearl of Lumina.',
            words: ['At', 'the', 'bottom', 'of', 'the', 'reef,', 'a', 'giant', 'clam', 'opened', 'slowly', 'to', 'share', 'the', 'singing', 'Pearl', 'of', 'Lumina.'],
            focusWords: ['bottom', 'giant', 'clam', 'singing'],
            question: 'What was inside the giant clam?',
            options: ['A treasure chest', 'The singing Pearl', 'A magic key'],
            correctIndex: 1
          }
        ]
      },
      {
        id: 'story_cosmic_bakery',
        title: 'The Gravity Muffin Bakery',
        theme: 'Magic & Food',
        illustration: '🧁✨',
        caption: 'Master Baker Oliver whisking zero-gravity batter into floating clouds.',
        pages: [
          {
            text: 'In the celestial clouds, Baker Oliver whipped starlight sugar into floating zero-gravity muffin cups.',
            words: ['In', 'the', 'celestial', 'clouds,', 'Baker', 'Oliver', 'whipped', 'starlight', 'sugar', 'into', 'floating', 'zero-gravity', 'muffin', 'cups.'],
            focusWords: ['celestial', 'whipped', 'starlight', 'floating'],
            question: 'What kind of sugar did Oliver whip?',
            options: ['Brown sugar', 'Maple syrup', 'Starlight sugar'],
            correctIndex: 2
          },
          {
            text: 'Each muffin that came out of the oven gently hovered in the air like a tiny edible hot-air balloon!',
            words: ['Each', 'muffin', 'that', 'came', 'out', 'of', 'the', 'oven', 'gently', 'hovered', 'in', 'the', 'air', 'like', 'a', 'tiny', 'edible', 'hot-air', 'balloon!'],
            focusWords: ['hovered', 'edible', 'balloon', 'oven'],
            question: 'How did the muffins behave?',
            options: ['Fell to the floor', 'Hovered like hot-air balloons', 'Turned into stones'],
            correctIndex: 1
          }
        ]
      },
      {
        id: 'story_clockwork_fox',
        title: 'The Clockwork Fox',
        theme: 'Forest & Inventions',
        illustration: '🦊⚙️',
        caption: 'Fern the fox winding her brass tail beneath the whispering pines.',
        pages: [
          {
            text: 'Fern the clockwork fox woke when the sun ticked over the pine trees.',
            words: ['Fern', 'the', 'clockwork', 'fox', 'woke', 'when', 'the', 'sun', 'ticked', 'over', 'the', 'pine', 'trees.'],
            focusWords: ['clockwork', 'fox', 'ticked', 'pine'],
            question: 'When did Fern wake up?',
            options: ['At midnight', 'When the sun ticked over the pines', 'After lunch'],
            correctIndex: 1
          },
          {
            text: 'Her brass tail had stopped, so she could not wag hello to her friends.',
            words: ['Her', 'brass', 'tail', 'had', 'stopped,', 'so', 'she', 'could', 'not', 'wag', 'hello', 'to', 'her', 'friends.'],
            focusWords: ['brass', 'tail', 'stopped', 'friends'],
            question: 'Why could Fern not wag hello?',
            options: ['She was sleepy', 'Her tail was hidden', 'Her brass tail had stopped'],
            correctIndex: 2
          },
          {
            text: 'Kind Mole turned her golden key three times, and her tail wagged with a happy click.',
            words: ['Kind', 'Mole', 'turned', 'her', 'golden', 'key', 'three', 'times,', 'and', 'her', 'tail', 'wagged', 'with', 'a', 'happy', 'click.'],
            focusWords: ['golden', 'key', 'wagged', 'happy'],
            question: 'Who turned the golden key?',
            options: ['Kind Mole', 'A robot bird', 'Fern herself'],
            correctIndex: 0
          }
        ]
      },
      {
        id: 'story_kite_festival',
        title: 'Mia and the Rainbow Kite',
        theme: 'Sky & Friendship',
        illustration: '🪁🌈',
        caption: 'Mia running through the meadow as her rainbow kite climbs the wind.',
        pages: [
          {
            text: 'Mia painted her kite with every colour of the rainbow.',
            words: ['Mia', 'painted', 'her', 'kite', 'with', 'every', 'colour', 'of', 'the', 'rainbow.'],
            focusWords: ['painted', 'kite', 'colour', 'rainbow'],
            question: 'What did Mia paint on her kite?',
            options: ['Stars only', 'Every colour of the rainbow', 'A big cat'],
            correctIndex: 1
          },
          {
            text: 'The wind lifted the kite high above the meadow, and it danced beside the clouds.',
            words: ['The', 'wind', 'lifted', 'the', 'kite', 'high', 'above', 'the', 'meadow,', 'and', 'it', 'danced', 'beside', 'the', 'clouds.'],
            focusWords: ['wind', 'lifted', 'meadow', 'danced'],
            question: 'Where did the kite dance?',
            options: ['Beside the clouds', 'Inside the house', 'Under a tree'],
            correctIndex: 0
          },
          {
            text: 'When the string slipped, little Sam caught it and cheered, and they flew the kite together.',
            words: ['When', 'the', 'string', 'slipped,', 'little', 'Sam', 'caught', 'it', 'and', 'cheered,', 'and', 'they', 'flew', 'the', 'kite', 'together.'],
            focusWords: ['string', 'slipped', 'caught', 'together'],
            question: 'Who caught the kite string?',
            options: ['Mia', 'A puppy', 'Little Sam'],
            correctIndex: 2
          }
        ]
      }
    ]
  },

  // ==========================================
  // 2. WRITING & HANDWRITING REALM
  // ==========================================
  writing: {
    runes: [
      {
        char: 'A',
        type: 'uppercase',
        hint: 'Start at the top star, slide down left, slide down right, bridge the middle!',
        guidePoints: [
          { x: 180, y: 40 },
          { x: 70, y: 250 },
          { x: 180, y: 40 },
          { x: 290, y: 250 },
          { x: 120, y: 160 },
          { x: 240, y: 160 }
        ]
      },
      {
        char: 'B',
        type: 'uppercase',
        hint: 'Line straight down, go back to top, round the upper belly, round the lower belly!',
        guidePoints: [
          { x: 100, y: 40 },
          { x: 100, y: 250 },
          { x: 100, y: 40 },
          { x: 220, y: 90 },
          { x: 100, y: 140 },
          { x: 230, y: 195 },
          { x: 100, y: 250 }
        ]
      },
      {
        char: 'S',
        type: 'uppercase',
        hint: 'Curve left like the crescent moon, swoop across, curve forward!',
        guidePoints: [
          { x: 250, y: 70 },
          { x: 180, y: 40 },
          { x: 100, y: 90 },
          { x: 180, y: 140 },
          { x: 260, y: 200 },
          { x: 180, y: 255 },
          { x: 90, y: 220 }
        ]
      },
      {
        char: '8',
        type: 'number',
        hint: 'Make an S and do not wait, climb back up to close the eight!',
        guidePoints: [
          { x: 180, y: 40 },
          { x: 110, y: 90 },
          { x: 180, y: 140 },
          { x: 250, y: 200 },
          { x: 180, y: 260 },
          { x: 110, y: 200 },
          { x: 180, y: 140 },
          { x: 250, y: 90 },
          { x: 180, y: 40 }
        ]
      },
      {
        char: 'C',
        type: 'uppercase',
        hint: 'Start near the top right, curve around like a crescent moon, and stop!',
        guidePoints: [
          { x: 260, y: 80 }, { x: 200, y: 45 }, { x: 120, y: 70 }, { x: 85, y: 140 },
          { x: 110, y: 215 }, { x: 185, y: 255 }, { x: 260, y: 225 }
        ]
      },
      {
        char: 'E',
        type: 'uppercase',
        hint: 'Top bar, back, middle bar, back, down, bottom bar — three shelves!',
        guidePoints: [
          { x: 110, y: 45 }, { x: 250, y: 45 }, { x: 110, y: 45 }, { x: 110, y: 150 },
          { x: 220, y: 150 }, { x: 110, y: 150 }, { x: 110, y: 255 }, { x: 255, y: 255 }
        ]
      },
      {
        char: 'H',
        type: 'uppercase',
        hint: 'Down one tower, across the bridge, then down the other tower!',
        guidePoints: [
          { x: 100, y: 45 }, { x: 100, y: 255 }, { x: 100, y: 150 },
          { x: 260, y: 150 }, { x: 260, y: 45 }, { x: 260, y: 255 }
        ]
      },
      {
        char: 'L',
        type: 'uppercase',
        hint: 'Slide straight down, then march along the ground!',
        guidePoints: [{ x: 110, y: 45 }, { x: 110, y: 255 }, { x: 260, y: 255 }]
      },
      {
        char: 'M',
        type: 'uppercase',
        hint: 'Up, dive to the middle valley, climb up, and slide down!',
        guidePoints: [
          { x: 80, y: 255 }, { x: 80, y: 45 }, { x: 180, y: 160 },
          { x: 280, y: 45 }, { x: 280, y: 255 }
        ]
      },
      {
        char: 'O',
        type: 'uppercase',
        hint: 'Round and round like a full moon, back to where you started!',
        guidePoints: [
          { x: 180, y: 45 }, { x: 255, y: 85 }, { x: 275, y: 150 }, { x: 250, y: 220 },
          { x: 180, y: 255 }, { x: 110, y: 220 }, { x: 85, y: 150 }, { x: 105, y: 85 },
          { x: 180, y: 45 }
        ]
      },
      {
        char: 'T',
        type: 'uppercase',
        hint: 'Draw the top bar, then a tall stem down the middle!',
        guidePoints: [
          { x: 80, y: 45 }, { x: 280, y: 45 }, { x: 180, y: 45 }, { x: 180, y: 255 }
        ]
      },
      {
        char: 'a',
        type: 'lowercase',
        hint: 'A little round belly, then a tall stem down beside it!',
        guidePoints: [
          { x: 235, y: 115 }, { x: 165, y: 90 }, { x: 105, y: 130 }, { x: 105, y: 200 },
          { x: 165, y: 235 }, { x: 235, y: 205 }, { x: 235, y: 90 }, { x: 235, y: 255 }
        ]
      },
      {
        char: 'c',
        type: 'lowercase',
        hint: 'A small crescent moon that sits between the lines!',
        guidePoints: [
          { x: 250, y: 115 }, { x: 185, y: 90 }, { x: 115, y: 120 }, { x: 100, y: 170 },
          { x: 130, y: 225 }, { x: 195, y: 240 }, { x: 250, y: 215 }
        ]
      },
      {
        char: '2',
        type: 'number',
        hint: 'Curve around the top, swoop down, and slide along the ground!',
        guidePoints: [
          { x: 110, y: 95 }, { x: 165, y: 45 }, { x: 240, y: 70 }, { x: 245, y: 135 },
          { x: 110, y: 255 }, { x: 265, y: 255 }
        ]
      },
      {
        char: '5',
        type: 'number',
        hint: 'Top bar, down a little, then a round belly at the bottom!',
        guidePoints: [
          { x: 255, y: 45 }, { x: 115, y: 45 }, { x: 110, y: 140 }, { x: 200, y: 135 },
          { x: 255, y: 180 }, { x: 230, y: 240 }, { x: 150, y: 258 }, { x: 100, y: 225 }
        ]
      },
      {
        char: '7',
        type: 'number',
        hint: 'Across the top, then a long slide down to the corner!',
        guidePoints: [{ x: 95, y: 45 }, { x: 270, y: 45 }, { x: 150, y: 255 }]
      },
      {
        char: '⭐',
        type: 'celestial_rune',
        hint: 'Draw the 5-point cosmic star without lifting your stylus!',
        guidePoints: [
          { x: 180, y: 40 },
          { x: 220, y: 250 },
          { x: 80, y: 120 },
          { x: 280, y: 120 },
          { x: 140, y: 250 },
          { x: 180, y: 40 }
        ]
      }
    ],
    storyPrompts: [
      {
        id: 'prompt_forest_secret',
        starter: 'Deep inside the whispering crystal forest, you find a tiny golden key wrapped in glowing ivy...',
        question: 'What door or chest does this magical key unlock?',
        suggestedWords: ['crystal chest', 'secret tree door', 'music box', 'dragon vault', 'star portal']
      },
      {
        id: 'prompt_submarine',
        starter: 'Your submarine turns on its floodlights in the deep ocean trench, illuminating a castle made entirely of pearls...',
        question: 'Who comes out of the pearl castle to greet you?',
        suggestedWords: ['mermaid queen', 'glowing octopus', 'sea turtle elder', 'dolphin knight', 'coral sprite']
      },
      {
        id: 'prompt_space_station',
        starter: 'You step out of the lunar airlock and see footprints made of sparkling stardust leading over the crater ridge...',
        question: 'What friendly alien or secret machine is waiting over the hill?',
        suggestedWords: ['starlight puppy', 'telescope rover', 'friendly robot', 'galaxy gardener', 'crystal beacon']
      },
      {
        id: 'prompt_dragon_bakery',
        starter: 'The dragon bakery smells of cinnamon, and the smallest dragon is afraid of the big oven...',
        question: 'How do you help the little dragon bake its first cake?',
        suggestedWords: ['tiny oven mitts', 'a brave song', 'cooling spell', 'berry frosting', 'grandma dragon']
      },
      {
        id: 'prompt_moon_train',
        starter: 'The midnight moon-train stops at your window, and the conductor is a very polite owl...',
        question: 'Where does the moon-train take you first?',
        suggestedWords: ['cloud station', 'comet bridge', 'sleeping volcano', 'starlight market', 'rainbow tunnel']
      },
      {
        id: 'prompt_talking_tree',
        starter: 'In the library garden, the oldest tree opens one sleepy eye and whispers your name...',
        question: 'What secret story does the tree want to tell you?',
        suggestedWords: ['lost treasure map', 'first rainbow', 'singing river', 'tiny knights', 'moon seed']
      }
    ],
    // Anagram Word Forge puzzles, easiest first. `letters` is the scrambled
    // bank shown to the child; it must be an anagram of `target`.
    anagramPuzzles: [
      { target: 'STAR', letters: ['T', 'S', 'R', 'A'], hint: 'A sparkling celestial diamond in the night sky', rhyme: 'FAR and CAR' },
      { target: 'MOON', letters: ['O', 'M', 'N', 'O'], hint: 'Glows like silver over the sleeping world', rhyme: 'SOON and TUNE' },
      { target: 'BOOK', letters: ['O', 'B', 'K', 'O'], hint: 'Filled with wondrous tales and magical secrets', rhyme: 'LOOK and COOK' },
      { target: 'FISH', letters: ['S', 'F', 'H', 'I'], hint: 'Swims and sparkles under the sea', rhyme: 'WISH and DISH' },
      { target: 'TREE', letters: ['E', 'T', 'E', 'R'], hint: 'Tall and leafy, it gives us shade', rhyme: 'BEE and SEA' },
      { target: 'CAKE', letters: ['A', 'K', 'C', 'E'], hint: 'A sweet treat with candles on top', rhyme: 'LAKE and SNAKE' },
      { target: 'RAIN', letters: ['I', 'R', 'N', 'A'], hint: 'Drops that fall from grey clouds', rhyme: 'TRAIN and PLANE' },
      { target: 'APPLE', letters: ['P', 'A', 'E', 'P', 'L'], hint: 'A crunchy red fruit from the orchard', rhyme: '— it has a double P in the middle!' },
      { target: 'ROCKET', letters: ['K', 'R', 'T', 'O', 'C', 'E'], hint: 'Blasts off to visit the stars', rhyme: 'POCKET' },
      { target: 'DRAGON', letters: ['G', 'D', 'N', 'R', 'A', 'O'], hint: 'A mighty winged friend who breathes gentle fire', rhyme: 'WAGON' }
    ]
  },

  // ==========================================
  // 3. MATHEMATICS REALM
  // ==========================================
  math: {
    tenFrameChallenges: [
      {
        id: 'tf_1',
        title: 'Level 1: Making 10 with Starlight Orbs',
        instruction: 'We have 6 amber orbs. Place enough crystals to fill the ten-frame (10 in total)!',
        initialCount: 6,
        targetSum: 10,
        correctAnswer: 4,
        hintMetaphor: 'Imagine a carton that holds 10 crystals. 6 are inside — how many empty spots?'
      },
      {
        id: 'tf_2',
        title: 'Level 2: Summoning 7 Crystals',
        instruction: 'There are 3 blue gems. Add more gems until there are exactly 7 on the board!',
        initialCount: 3,
        targetSum: 7,
        correctAnswer: 4,
        hintMetaphor: 'Start from 3, and count up: 4, 5, 6, 7!'
      },
      {
        id: 'tf_3',
        title: 'Level 3: Double Five Symmetry',
        instruction: 'Place 9 orbs to charge the celestial beacon. (Notice only 1 empty slot remains!)',
        initialCount: 5,
        targetSum: 9,
        correctAnswer: 4,
        hintMetaphor: '5 on top row + 4 on bottom row = 9!'
      }
    ],
    balanceScaleChallenges: [
      {
        id: 'scale_1',
        title: 'Level 1: Single Weight Balance',
        leftWeights: [5, 3], // Total 8
        rightWeights: [4],   // Needs 4
        targetMissingWeight: 4,
        options: [2, 4, 6, 8],
        instruction: 'Left pan: 5 + 3 = 8. Right pan has 4. What weight makes the beam perfectly level?'
      },
      {
        id: 'scale_2',
        title: 'Level 2: Celestial Gem Equivalence',
        leftWeights: [6, 4], // Total 10
        rightWeights: [7],   // Needs 3
        targetMissingWeight: 3,
        options: [1, 2, 3, 5],
        instruction: 'Left pan: 6 + 4 = 10. Right pan has 7. What gem completes 10?'
      },
      {
        id: 'scale_3',
        title: 'Level 3: Dual Gem Sum',
        leftWeights: [9],    // Total 9
        rightWeights: [3, 2], // Total 5, needs 4
        targetMissingWeight: 4,
        options: [2, 4, 5, 6],
        instruction: 'Left side: 9. Right side has 3 + 2 = 5. What weight restores perfect balance?'
      }
    ],
    fractionChallenges: [
      {
        id: 'frac_1',
        title: 'Level 1: Lunar Pizza Halves (2/4)',
        instruction: 'The pizza is sliced into 4 equal pieces. 2 slices are golden cheese. What fraction is that?',
        totalSlices: 4,
        selectedSlices: 2,
        fractionName: '2/4 or 1/2',
        options: ['1/4', '2/4 (Half)', '3/4', '4/4'],
        correctIndex: 1
      },
      {
        id: 'frac_2',
        title: 'Level 2: The Solar Gem Thirds (1/3)',
        instruction: 'The crystal is divided into 3 equal parts. 1 part is glowing emerald. What fraction is shaded?',
        totalSlices: 3,
        selectedSlices: 1,
        fractionName: '1/3',
        options: ['1/3', '2/3', '3/3', '1/2'],
        correctIndex: 0
      },
      {
        id: 'frac_3',
        title: 'Level 3: Three Quarters (3/4)',
        instruction: '3 out of 4 potion flasks are filled with purple stardust. What fraction is filled?',
        totalSlices: 4,
        selectedSlices: 3,
        fractionName: '3/4',
        options: ['1/4', '2/4', '3/4', '4/4'],
        correctIndex: 2
      }
    ],
    numberLineChallenges: [
      {
        id: 'nl_1',
        title: 'Level 1: Starlight Rover Addition',
        startPos: 3,
        hopDistance: 5,
        operation: '+',
        targetPos: 8,
        instruction: 'Start at number 3 and jump forward 5 spaces (+5). Where does your rover land?'
      },
      {
        id: 'nl_2',
        title: 'Level 2: Froggy River Subtraction',
        startPos: 9,
        hopDistance: 4,
        operation: '-',
        targetPos: 5,
        instruction: 'Froggy starts at lily pad 9 and hops backward 4 spaces (-4). Where is Froggy now?'
      },
      {
        id: 'nl_3',
        title: 'Level 3: Double Hop Challenge',
        startPos: 2,
        hopDistance: 6,
        operation: '+',
        targetPos: 8,
        instruction: 'Start at 2 and leap 6 numbers forward (+6). Land your rover on the target!'
      }
    ]
  },

  // ==========================================
  // 4. PERSONALIZATION THEMES
  // ==========================================
  themes: [
    { id: 'dragons', name: 'Mystic Dragons & Mountain Castles', icon: '🐉', companionGreet: 'Welcome, brave Dragon Rider!' },
    { id: 'space', name: 'Cosmic Space & Lunar Explorers', icon: '🚀', companionGreet: 'Greetings, Star Explorer!' },
    { id: 'ocean', name: 'Deep Ocean & Coral Kingdoms', icon: '🐬', companionGreet: 'Ahoy, Marine Adventurer!' },
    { id: 'forest', name: 'Whispering Forest & Clockwork Fox', icon: '🦊', companionGreet: 'Hello, Woodland Guardian!' }
  ]
};
