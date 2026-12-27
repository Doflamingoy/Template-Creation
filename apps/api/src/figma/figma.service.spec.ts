import { describe, expect, it } from 'vitest';
import {
  cardParts,
  cardStyle,
  frameLook,
  libraryImages,
  logoComponentId,
  mobileStrip,
  navIconIds,
  parseFigmaLink,
  popupParts,
  popupStyle,
  swatchColors,
  variableColors,
} from './figma.service.js';

const red = { r: 1, g: 0, b: 0 };
const ink = { r: 10 / 255, g: 4 / 255, b: 7 / 255 };
const solid = (color: { r: number; g: number; b: number }) => [
  { type: 'SOLID', color },
];

/** A style guide row: the token frame (with its own background), its color chip and its label. */
const swatch = (name: string, color: { r: number; g: number; b: number }) => ({
  name,
  type: 'FRAME',
  fills: solid({ r: 0.5, g: 0.5, b: 0.5 }),
  children: [
    { name: 'sw', type: 'FRAME', fills: solid(color) },
    { name, type: 'TEXT', fills: solid({ r: 1, g: 1, b: 1 }) },
  ],
});

describe('parseFigmaLink', () => {
  it('reads the file key and node id', () => {
    expect(
      parseFigmaLink(
        'https://www.figma.com/design/Br6DT3U8PCPS6VV1vuBlOJ/Alice_Theme_2?node-id=24-2',
      ),
    ).toEqual({ fileKey: 'Br6DT3U8PCPS6VV1vuBlOJ', nodeId: '24:2' });
  });

  it('reads old /file/ links and uses a branch key as the file', () => {
    expect(parseFigmaLink('https://figma.com/file/abcdefghij1234/X')).toEqual({
      fileKey: 'abcdefghij1234',
    });
    expect(
      parseFigmaLink(
        'https://www.figma.com/design/abcdefghij1234/branch/zyxwvutsrq9876/X',
      ),
    ).toEqual({
      fileKey: 'zyxwvutsrq9876',
    });
  });

  it('refuses other sites and non-design links', () => {
    expect(
      parseFigmaLink('https://evil.example/design/abcdefghij1234/X'),
    ).toBeNull();
    expect(
      parseFigmaLink('https://www.figma.com/board/abcdefghij1234/X'),
    ).toBeNull();
    expect(parseFigmaLink('not a link')).toBeNull();
  });
});

describe('swatchColors', () => {
  it('reads token swatches by mode, from the chip and not the label', () => {
    const modes = swatchColors([
      {
        name: '01 — Foundations',
        type: 'SECTION',
        children: [
          {
            name: 'Dark Mode',
            type: 'FRAME',
            children: [swatch('bg/page', ink), swatch('bg/brand', red)],
          },
          {
            name: 'Light Mode',
            type: 'FRAME',
            children: [swatch('bg/page', red)],
          },
        ],
      },
    ]);
    expect(modes).toEqual({
      dark: { 'bg/page': '#0a0407', 'bg/brand': '#ff0000' },
      light: { 'bg/page': '#ff0000' },
    });
  });

  it('keeps the first swatch of a name and skips layers that aren’t tokens', () => {
    const modes = swatchColors([
      {
        name: 'Grid',
        type: 'FRAME',
        children: [
          swatch('bg/page', ink),
          swatch('bg/page', red),
          swatch('Card', red),
        ],
      },
    ]);
    expect(modes).toEqual({ dark: { 'bg/page': '#0a0407' } });
  });
});

describe('variableColors', () => {
  it('reads color variables by mode and follows aliases', () => {
    const modes = variableColors({
      variableCollections: {
        prim: { defaultModeId: 'p', modes: [{ modeId: 'p', name: 'Value' }] },
        sem: {
          defaultModeId: 'd',
          modes: [
            { modeId: 'd', name: 'Dark' },
            { modeId: 'l', name: 'Light' },
          ],
        },
      },
      variables: {
        v1: {
          name: 'brand/500',
          resolvedType: 'COLOR',
          variableCollectionId: 'prim',
          valuesByMode: { p: { ...red, a: 1 } },
        },
        v2: {
          name: 'bg/brand',
          resolvedType: 'COLOR',
          variableCollectionId: 'sem',
          valuesByMode: {
            d: { type: 'VARIABLE_ALIAS', id: 'v1' },
            l: { ...ink, a: 1 },
          },
        },
        v3: {
          name: 'space/md',
          resolvedType: 'FLOAT',
          variableCollectionId: 'sem',
          valuesByMode: { d: 16, l: 16 },
        },
      },
    });
    expect(modes).toEqual({
      dark: { 'brand/500': '#ff0000', 'bg/brand': '#ff0000' },
      light: { 'bg/brand': '#0a0407' },
    });
  });
});

describe('libraryImages', () => {
  it('lists image-filled layers by name and skips the rest', () => {
    const ref = 'a'.repeat(40);
    expect(
      libraryImages([
        {
          name: '_Asset Library — upgrade art',
          type: 'FRAME',
          children: [
            {
              name: ' hero-landing ',
              type: 'RECTANGLE',
              fills: [{ type: 'IMAGE', imageRef: ref }],
            },
            {
              name: 'hidden',
              type: 'RECTANGLE',
              fills: [{ type: 'IMAGE', imageRef: ref, visible: false }],
            },
            { name: 'favicon', type: 'FRAME', fills: solid(red) },
          ],
        },
      ]),
    ).toEqual([{ name: 'hero-landing', ref }]);
  });
});

describe('navIconIds', () => {
  it('reads the Nav Icon set’s variants by name', () => {
    expect(
      navIconIds([
        {
          name: '02 — Components',
          type: 'SECTION',
          children: [
            { name: 'Button', type: 'COMPONENT_SET', children: [] },
            {
              name: 'Panel / Nav Icon',
              type: 'FRAME',
              children: [
                {
                  name: 'Nav Icon',
                  type: 'COMPONENT_SET',
                  children: [
                    { id: '1:1', name: 'Name=slots', type: 'COMPONENT' },
                    {
                      id: '1:2',
                      name: 'Size=20, Name=VIP-Club',
                      type: 'COMPONENT',
                    },
                    { id: '1:3', name: 'Unnamed', type: 'COMPONENT' },
                  ],
                },
              ],
            },
          ],
        } as never,
      ]),
    ).toEqual({ slots: '1:1', 'vip-club': '1:2' });
  });
});

describe('logoComponentId', () => {
  it('finds the logo component, a lockup first', () => {
    expect(
      logoComponentId([
        {
          name: '02 · Components — Atoms',
          type: 'SECTION',
          children: [
            { id: '1:1', name: 'Logo / Mark', type: 'COMPONENT' },
            {
              name: 'Panel / Logo',
              type: 'FRAME',
              children: [
                { id: '1:2', name: 'Logo / Lockup', type: 'COMPONENT' },
              ],
            },
            { id: '1:3', name: 'Provider Logo', type: 'COMPONENT' },
          ],
        } as never,
      ]),
    ).toBe('1:2');
  });

  it('is null without a logo component', () => {
    expect(
      logoComponentId([
        {
          name: 'Components',
          type: 'SECTION',
          children: [{ name: 'Logo', type: 'TEXT' }],
        } as never,
      ]),
    ).toBeNull();
  });
});

describe('popupStyle / popupParts', () => {
  const green = { r: 0, g: 0.5, b: 0 };
  const popup = {
    name: 'Pop-up / Sign Up',
    type: 'COMPONENT',
    fills: solid(ink),
    strokes: [{ type: 'SOLID', color: green, opacity: 0.5 }],
    children: [
      {
        name: 'Art Panel',
        type: 'FRAME',
        children: [
          {
            name: 'Art',
            type: 'RECTANGLE',
            fills: [{ type: 'IMAGE', imageRef: 'art1' }],
          },
          {
            name: 'Scrim',
            type: 'RECTANGLE',
            fills: [
              {
                type: 'GRADIENT_LINEAR',
                gradientHandlePositions: [
                  { x: 0.5, y: 0 },
                  { x: 0.5, y: 1 },
                ],
                gradientStops: [
                  { position: 0, color: { ...ink, a: 0 } },
                  { position: 1, color: ink },
                ],
              },
            ],
          },
          {
            name: 'Headline',
            type: 'TEXT',
            characters: 'Big Win',
            fills: solid(green),
            strokes: solid(ink),
            strokeWeight: 2,
            style: { fontFamily: 'Lilita One', fontSize: 34, lineHeightPx: 40 },
          },
          {
            name: 'Line',
            type: 'TEXT',
            characters: 'Join now.',
            fills: solid(red),
            style: { fontSize: 14 },
          },
        ],
      },
      {
        name: 'Form',
        type: 'FRAME',
        fills: [{ type: 'IMAGE', imageRef: 'chart', opacity: 0.06 }],
        children: [
          {
            name: 'Close',
            type: 'INSTANCE',
            fills: solid(red),
            strokes: solid(green),
            children: [{ name: 'Glyph', type: 'VECTOR', fills: solid(ink) }],
          },
          {
            name: 'Email / Phone',
            type: 'INSTANCE',
            fills: solid(ink),
            strokes: solid(red),
            children: [{ name: 'Value', type: 'TEXT', fills: solid(green) }],
          },
          {
            name: 'Register',
            type: 'INSTANCE',
            fills: solid(green),
            children: [{ name: 'Label', type: 'TEXT', fills: solid(ink) }],
          },
        ],
      },
    ],
  };

  it('reads the look from the layers the templates name', () => {
    expect(popupStyle(popup as never)).toEqual({
      background: '#0a0407',
      edge: 'rgb(0 128 0 / 50%)',
      shade: 'linear-gradient(180deg, rgb(10 4 7 / 0%) 0%, #0a0407 100%)',
      title: '#008000',
      titleStroke: '2px #0a0407',
      font: 'Lilita One',
      titleSize: 34,
      titleLine: 40,
      text: '#ff0000',
      input: '#0a0407',
      inputEdge: '#ff0000',
      placeholder: '#008000',
      control: '#ff0000',
      controlEdge: '#008000',
      controlIcon: '#0a0407',
      button: '#008000',
      buttonText: '#0a0407',
    });
  });

  it('finds the art, the form pattern and the copy', () => {
    expect(popupParts(popup as never)).toEqual({
      art: 'art1',
      pattern: 'chart',
      patternOpacity: 0.06,
      copy: { sideTitle: 'Big Win', sideText: 'Join now.' },
    });
  });
});

describe('mobileStrip', () => {
  it('reads the phone pop-up picture strip: its height and shade', () => {
    const ink = { r: 0, g: 0, b: 0 };
    expect(
      mobileStrip({
        name: 'Pop-up / Sign In — Mobile',
        type: 'COMPONENT',
        children: [
          {
            name: 'Art Banner',
            type: 'FRAME',
            absoluteBoundingBox: { width: 390, height: 240 },
            children: [
              {
                name: 'Scrim',
                type: 'RECTANGLE',
                fills: [{ type: 'SOLID', color: ink, opacity: 0.5 }],
              },
            ],
          },
        ],
      } as never),
    ).toEqual({ mobileBanner: 240, mobileShade: 'rgb(0 0 0 / 50%)' });
  });
});

describe('Feature Cards', () => {
  const blue = { r: 0.17, g: 0.38, b: 0.66 };
  const card = {
    name: 'Feature Card / Casino',
    type: 'FRAME',
    absoluteBoundingBox: { x: 0, y: 0, width: 596, height: 148 },
    fills: [
      { type: 'SOLID', color: ink },
      {
        type: 'IMAGE',
        scaleMode: 'STRETCH',
        imageRef: 'scene',
        imageTransform: [
          [1, 0, 0],
          [0, 0.5, 0.25],
        ],
      },
      {
        type: 'IMAGE',
        scaleMode: 'TILE',
        imageRef: 'pattern',
        opacity: 0.14,
        scalingFactor: 0.25,
      },
      {
        type: 'GRADIENT_RADIAL',
        gradientStops: [
          { position: 0, color: { ...red, a: 0.18 } },
          { position: 1, color: { ...red, a: 0 } },
        ],
      },
    ],
    strokes: [{ type: 'SOLID', color: red, opacity: 0.6 }],
    children: [
      {
        name: 'Button / Tertiary',
        type: 'FRAME',
        fills: solid(blue),
        strokes: solid(red),
        children: [
          {
            name: 'Play Now',
            type: 'TEXT',
            fills: solid({ r: 1, g: 1, b: 1 }),
          },
        ],
      },
      {
        name: 'Illustration',
        type: 'FRAME',
        absoluteBoundingBox: { x: 365, y: -39, width: 338, height: 226 },
      },
    ],
  };

  it('reads the look: glow, edge, button, pattern strength', () => {
    expect(cardStyle(card as never)).toEqual({
      glow: 'rgb(255 0 0 / 18%)',
      edge: 'rgb(255 0 0 / 60%)',
      button: '#2b61a8',
      buttonEdge: '#ff0000',
      buttonText: '#ffffff',
      patternOpacity: 0.14,
    });
  });

  it('reads the pictures, the scene crop and the illustration place', () => {
    expect(cardParts(card as never)).toEqual({
      scene: 'scene',
      pattern: 'pattern',
      patternScale: 0.25,
      scenePosition: 'center 50%',
      artWidth: 338,
      artHeight: 226,
      artTop: -39,
      artRight: -107,
    });
  });
});

describe('template frames (CTA Strip, Install Banner)', () => {
  it('reads the background layers, title, line, button and art', () => {
    const look = frameLook({
      name: '08 · CTA Strip / With logos',
      type: 'FRAME',
      absoluteBoundingBox: { x: 0, y: 100, width: 1216, height: 96 },
      fills: [
        { type: 'SOLID', color: ink },
        { type: 'IMAGE', scaleMode: 'FILL', imageRef: 'bg', opacity: 0.75 },
      ],
      strokes: solid(red),
      children: [
        {
          name: 'Title',
          type: 'TEXT',
          fills: solid(red),
          strokes: solid(ink),
          strokeWeight: 1,
          style: {
            fontFamily: 'Titan One',
            fontWeight: 400,
            fontSize: 20,
            lineHeightPx: 28,
          },
        },
        {
          name: 'Line',
          type: 'TEXT',
          fills: solid(ink),
          style: { fontSize: 13 },
        },
        {
          name: 'Button / On-brand',
          type: 'FRAME',
          fills: solid(red),
          children: [
            {
              name: 'Claim',
              type: 'TEXT',
              fills: solid(ink),
              style: { fontSize: 14, fontWeight: 600 },
            },
          ],
        },
        {
          name: 'Strip Art',
          type: 'RECTANGLE',
          absoluteBoundingBox: { x: 861, y: 81, width: 186, height: 138 },
          fills: [{ type: 'IMAGE', imageRef: 'art' }],
        },
      ],
    } as never);
    expect(look).toEqual({
      width: 1216,
      height: 96,
      paints: [
        { type: 'solid', color: '#0a0407' },
        { type: 'image', ref: 'bg', mode: 'FILL', opacity: 0.75 },
      ],
      base: '#0a0407',
      edge: '#ff0000',
      title: {
        fill: '#ff0000',
        stroke: '1px #0a0407',
        font: 'Titan One',
        weight: 400,
        size: 20,
        line: 28,
      },
      text: '#0a0407',
      button: { fill: '#ff0000', text: '#0a0407', weight: 600 },
      art: { ref: 'art', width: 186, height: 138, top: -19, right: 169 },
    });
  });
});
