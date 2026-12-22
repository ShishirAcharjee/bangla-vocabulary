# বাংলার ফল, গাছ ও খাবার

A picture vocabulary of 321 fruits, plants, flowers, vegetables and dishes of Bangladesh, in Bangla and English.

**Open the site:** https://shishiracharjee.github.io/bangla-vocabulary/

## What it has

- Bangla and English names, each with its pronunciation in the other script
- Other common names, such as বাঙ্গি / ফুটি and Eggplant / Brinjal
- A photo for almost every word
- Speaker buttons that use your browser's own voices
- Search in both languages, a picture quiz and a printable chart

## Run it on your computer

Download the files and open `index.html`. There is nothing to install.

Photos load from Wikimedia Commons. To keep a copy for offline use, run this once while online:

```
python download_images.py
```

English sound works in almost every browser. Bangla sound needs a Bangla voice: Microsoft Edge has one, and Android phones can add one in the text-to-speech settings.

## Add or change a word

Edit `js/words.js`. Each line is one word, and the notes at the top of the file explain the parts.

To use your own picture, name it after the word's id, such as `satkara-beef.jpg`, put it in `images`, and list it in `images/local.js`:

```js
window.LOCAL_IMAGES = { "satkara-beef": "images/satkara-beef.jpg" };
```

Two words still need a photo: `satkara-beef` and `lily-stem`.

## Credits

- Photos: Wikimedia Commons. Open a picture on the site to see its photographer and licence.
- Fonts: Baloo Da 2 and Hind Siliguri, under the SIL Open Font License (in `fonts`).
