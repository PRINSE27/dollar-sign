<div align="center">

# $ Dollar $ign

**A luxury brand website with 3D product studios.**
Design your own sneakers, watches and sunglasses, then see them turn in real time.

[**Live site**](https://dollarsign1time.vercel.app/) · [Report a problem](https://github.com/PRINSE27/dollar-sign/issues)

![Dollar $ign home page](docs/home.png)

</div>

> Dollar $ign is a demo brand. Nothing is for sale and no payment is taken.

## What it is

Dollar $ign is a made-up luxury brand with three collections. Each one has its own studio where you change the product and watch it update smoothly in 3D. Everything is styled in black, champagne gold and ivory, and the $ mark appears on every product.

| Sneakers | Watches | Sunglasses |
| --- | --- | --- |
| ![Sneakers studio](docs/sneakers.png) | ![Watches studio](docs/watches.png) | ![Sunglasses studio](docs/sunglasses.png) |

## Features

**Sneakers**
- Low, mid and high tops. The ankle rises smoothly when you switch height.
- Eight parts to colour on their own: upper, tongue, sole, laces, $ logo, heel tabs, eyelets and collar.
- Sixteen colours, a free colour picker and four ready-made colourways.
- Five finishes for each part: nappa, knit, suede, patent and metallic.
- The $ logo sits on both sides, at the heel and under the sole.
- Six camera views: spin, side, front, heel, top and sole.
- UK sizes 5 to 12.

**Watches**
- Three models (Heritage, Chronograph, Marine) in four case metals.
- Six dial colours and four straps, including metal links.
- The dial is painted live with the $ mark, hands and sub-dials.

**Sunglasses**
- Three frame shapes (Aviator, Sovereign, Halo) in four metals.
- Six lens colours with gradient, solid or mirror styles.

**In every studio**
- Add to bag, with a bag that survives a page refresh.
- Undo and redo, up to 50 steps.
- Save designs on your device and open them again later.
- Take a photo of your design.
- Surprise me, a random design in one click.
- Reset to the starting design.
- A layout that works on phones.

## Built with

- [React](https://react.dev) and [Vite](https://vitejs.dev)
- [Three.js](https://threejs.org) for all the 3D
- Plain CSS, with no UI library
- Fonts: Bodoni Moda and Jost, from Google Fonts

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/PRINSE27/dollar-sign.git
cd dollar-sign
npm install
npm run dev
```

Open https://dollarsign1time.vercel.app/.

To make a production build:

```bash
npm run build
```

The finished site is written to the `dist` folder.

## How it works

- **One shoe model, many shoes.** The sneaker is a single 3D model. At load time the code finds its separate pieces and sorts them into the eight parts. A small addition to the three.js shader then gives each part its own colour and finish, and projects the $ logos onto the surface.
- **Height by morphing.** Mid and high tops are made by moving the model's vertices smoothly upwards, so the shoe changes shape instead of swapping to another model.
- **Watches and sunglasses are built in code.** Their shapes come from three.js geometry, and the dials, lenses and logos are drawn on canvas textures.
- **One studio layout for all products.** A shared layout, a shared undo history hook and a shared shop store give every product the same tools.

## Project structure

```
public/shoe/            the sneaker 3D model and its textures
src/
  components/           Header, Atelier (studio layout), Viewer, ShoeViewer, Overlays
  hooks/                useDesign (undo and redo), Shop (bag and saved designs)
  pages/                Home, Sneakers, Watches, Sunglasses
  three/                shoe, watch, sunglasses, logos, photo helpers
  data/                 models, colours, finishes and prices
```

## Credits

- Sneaker 3D model: "MaterialsVariantsShoe" from the
  [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets),
  © 2021 Shopify, licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  It has been modified here: colours, finishes, height and the Dollar $ign logos.
- Watches and sunglasses were made for this project.
- Dollar $ign, the $ logo and all product designs are original to this project.

## About

Made by [PRINSE27](https://github.com/PRINSE27).
