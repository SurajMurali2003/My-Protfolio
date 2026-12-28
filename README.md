# Suraj Murali: my portfolio, played as a football match

Most portfolios are a page you read. Mine is a match you play.

<<<<<<< HEAD
Scroll, and my 3D player takes the ball from his own half to the goal. Every stage of the run shows a part of my work, and the contact form is the penalty that finishes it. Send me a message and he scores.
=======
Scroll, and my 3D player takes the ball from his own half to the goal. Every stage of the run shows a part of my work, and the contact form is the penalty that finishes it. Write me a message, press Shoot and he scores.
>>>>>>> 3ce5152 (Deply-2)

![Home page: the player under the stadium lights](docs/home.jpg)

## The match

| Section | On the pitch |
| --- | --- |
| Home | Player introduction under the floodlights |
| About | Full player profile |
| Work | He beats defenders one by one, and each one reveals a strength |
| Projects | Four teammates, one per project, pass the ball around |
| Skills | The MERN line-up, then a flick over the last defender |
| Interests | Keepy-uppies while you read about life off the pitch |
| Contact | Fouled in the box: pick a corner, write a message and take the penalty |

![A defender steps in during the run](docs/dribble.jpg)

## Features

- **Scroll-driven 3D match** that plays forwards and backwards
- **Aim your shot:** choose a corner in the form or click the goal itself
<<<<<<< HEAD
- **Contact form without a backend:** messages arrive in my inbox, and he only scores if the message was sent
=======
- **Contact form without a backend:** messages arrive in my inbox, sent in the background while he takes the penalty
>>>>>>> 3ce5152 (Deply-2)
- **Match clock and score** that follow your progress from 0' to 90'
- **Living stadium** with thousands of supporters, banners, flags and sound
- **Resume download** from the Player info button
- **Works on phones**, supports keyboard use and respects the reduced motion setting

![The penalty and contact form](docs/contact.jpg)

## Built with

| Technology | Used for |
| --- | --- |
| React and Vite | Page, components and build |
| Three.js and React Three Fiber | Stadium, players, ball and camera |
| Tailwind CSS | Layout and styling |
| Lenis | Smooth scrolling |
| Web Audio API | Kicks, tackles and whistles |
| FormSubmit | Delivering contact messages |

## How it works

1. The scroll position becomes one number, from 0 (Home) to 6 (Contact).
2. On every frame, the 3D scene eases towards that number.
3. The match logic uses it to place the players, ball and camera.

Players are built in code from simple shapes with joints, so there are no downloaded 3D models. The crowd uses instanced rendering, the 3D code loads separately from the page, and sharpness adjusts itself on slower devices.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

To create the production files in `dist`:

```bash
npm run build
```

## Project structure

```
public/              logos, stickers, sounds, resume
src/
  data/portfolio.js  all content: jobs, projects, skills, links
  components/        header, sections, contact form
  lib/               scroll position, sound, sending messages
  scene/             stadium, crowd, players, match and camera
```

To change any text, edit `src/data/portfolio.js`.

## Contact

Suraj Murali, MERN stack developer in Chennai. Open to work and open for projects.

- Email: surajmuralisriram@gmail.com
- LinkedIn: https://www.linkedin.com/in/suraj-murali-sri/
- GitHub: https://github.com/SurajMurali2003

Concept, story and design direction by Suraj Murali, built with AI-assisted development. Company and institute logos belong to their owners.
