# Quinch Theft Auto 67 title art

[Cover with title](title-art/cover.webp) · [Desktop preview](title-art/desktop.webp) · [Phone preview](title-art/mobile.webp)

The man in the blue jacket leans against the harbor rail above the street chase. On the right, the mountain citadel and lantern-lit port sit above a small beach scene. The woman appears in the bottom-right corner against the surf and palms. The screenshots use a sample account.

The built-in imagegen tool illustrated the [backdrop](../client/public/assets/ui/city-chase.webp) using the [original harbor cover](title-art/harbor.webp) and two supplied photographs. The browser positions the [transparent wordmark](../client/public/assets/ui/quinch-theft-auto-67.webp) independently to keep both portraits visible. The backdrop is a 1671 × 941 WebP and the wordmark is a 960 × 692 WebP, both encoded at quality 94.

## Beach panel edit prompt

<details>
<summary>Show the final imagegen prompt</summary>

```text
Use case: precise localized compositing edit. The first image with the man and woman is the cover to edit. The second unpopulated cover is only a reference for reconstructing the citadel and lantern street scenery that was hidden behind the woman. Return exactly one finished 16:9 wide cover in the same size and framing as the FIRST image.
Make a SMALL cameo out of the woman. Remove the big woman completely from the top right. Move her to a LITTLE BEACH SCENE ONLY IN THE BOTTOM RIGHT CORNER. The woman should now be about one THIRD of her previous height and below the level of the man's belt. Leave her nowhere else.
Edit only the right side. The entire left and middle of the FIRST cover must stay untouched, pixel-registered as closely as possible. Keep that deep dark empty left wedge with ghost palms, the exact man's original illustrated face, sunglasses, blue jacket, necklace, hands, pose and green handrail, the sun and helicopter over the skyline, the harbor, and the whole red coupe and police chase unchanged. The man remains the large main character.
Rebuild the right-hand column as THREE neat stacked illustrated slanting comic panels, each separated by confident continuous black diagonal ink lines matching the existing ones. Top right: fully restore the beautiful mountain castle, waterfall and bright sky from the second image. Middle right: restore a compact night street with warmly glowing red lanterns, tiled roofs and chrome jeepney. BOTTOM RIGHT: the SMALLEST panel, a tropical beach with pale golden sand, sunny curling turquoise surf, a palm tree and rocky green islets in the distance. Place this small beach vignette directly against the right and bottom edges of the canvas. It should be only the bottom 36% of the image height and the rightmost 28% of its width. Blend this panel with the existing comic layout, no inset rectangular photo.
Show the same copper-haired adult woman as a SMALL secondary detail within that beach panel, from her head to her hips, face at about x=85%, y=73% of the whole frame. The whole figure occupies only about 10% of the cover width and 32% of its height. Her head must be below the lower edge of the lantern street panel. Keep her previous facial likeness, expression, head tilt, long copper waves, bangs, white bikini with turquoise trim, relaxed stance and illustration style. REMOVE THE SILVER FOREHEAD CHAIN ENTIRELY. Natural bare forehead and smooth unadorned bangs. NO forehead accessories, gems, crowns, chains, dots, headdress or hair ornaments. Show plenty of the actual tropical beach around her. She must fit entirely inside the bottom-right beach panel, without crossing any gutters.
Preserve the confident poster inks, rich painterly cel shading, sunlit edges, screenprint textures and saturated color palette of the first image throughout. No added words, numbers, logos, frames, titles or UI. No other people.
```

</details>

## Initial portrait prompt

<details>
<summary>Show the imagegen prompt</summary>

```text
Use case: compositing, identity-preserving illustrated photo edit.
Input images: the widescreen illustrated city and red car montage is the EDIT TARGET and the style reference. The photo of the man in sunglasses and the photo of the copper-haired woman are the two portrait inserts. Please edit the existing 16:9 widescreen cover to feature BOTH of these exact people. Output just the finished edge-to-edge artwork. Same wide ratio as the city artwork, highest detail possible.
Preserve the entire left 31% as the original nearly black quiet diagonal area with ghosted palms and rooftop silhouettes. It must stay empty and very dark for a separate title and login form. Do not include a title, text, logo, UI or watermark anywhere in this image.
In the colorful remaining part of the artwork, integrate the two people as key players with bold clean silhouette cut-ins framing the sunset and red racing car. Draw them in the SAME premium realistic hand-inked, cel shaded, vintage action game poster style as the city. Use elegant confident deep ink edges, warm golden rim lighting from the sunset, blue indigo shadows and natural faces with fine features. The effect should be as faithful as inking directly over the supplied photographs. Keep real facial proportions, skin tones, natural expressions and the distinct identities of the original people. No face changes, exaggerating proportions, recasting, glamour retouching or cartoon simplification.
Left of the sunset, just to the right of the dark menu strip: the exact man from the first portrait, a large strong figure, from his hair down to his upper thighs. Preserve his pose precisely, leaning diagonally toward the right of the image against a green horizontal metal rail with the hand on the viewer's left resting on that rail and the other hand down at his side, head tilted, original tousled side parted black hair, black rectangular sunglasses, expression, jaw and lips. Do not mirror. Keep his original unzipped blue bomber jacket with black trim, black shirt, silver cross necklace, silver rings, oval silver belt buckle and black cargo jeans with the hanging chain. Do not include the corrugated wall. Blend him into the tropical harbor by the rail. His face should be near 46% across and about 26% down.
On the far right: a matching large eye-level beach portrait of the woman in her twenties from the second portrait. Preserve the exact tilt of her head, direct calm gaze, natural eye size, facial features and makeup. Keep her distinctive long wavy copper auburn hair, wispy straight bangs, and especially her ornate delicate silver crystal forehead chain with a center drop. Replace her white jacket with a stylish opaque white sporty bikini top with turquoise edging and matching swim bottoms. Natural, relaxed, confident upright pose. Frame from the top of her head to the waist or high hip like an editorial beach fashion portrait. Both characters get equal visual weight with the emphasis on their faces. Her face should be at about 83% across and 26% down.
Maintain the vivid sunset skyline, banking helicopter against a giant sun, and gleaming red drifting coupe with headlights clearly visible in their own diagonal panels between the two people. Tuck the mountain citadel and lantern street into the right background. Allow silhouettes to break across the bold black diagonal panel dividers like one beautifully composed original illustrated poster. Leave breathing room above both heads. All parts should share one coherent printed ink style. No other people, no extra hands, no cut-off heads, no white outline around characters, no added lettering.
```

</details>

## Original harbor cover prompt

```text
Use case: stylized-concept
Asset type: finished full-bleed widescreen 16:9 game title-screen background, 2560x1440 if possible. Art only. Make a striking original illustrated crime sandbox cover about a whole wild multi-city world. Absolutely no people, characters, pedestrians, faces, silhouettes of people, or visible occupants anywhere. All vehicle glass blacked out.
Composition: the entire LEFT 32% is a continuous very dark inky midnight petrol-black strip of natural negative space for a menu to be typeset later. Give it subtle screenprint grit, near-black silhouettes of tropical palms, city rooftops, and utility wires that disappear into the night. No light sources or busy detail in that left third. Its right edge is a bold slashed diagonal rising to the right, blending into the art with ragged dry-ink brush streaks. The remaining RIGHT two thirds explode with colour. A single interlocking montage of four spectacular large illustrated scenes with strong asymmetric diagonals divided by thick clean BLACK ink gutters like the tilted panels of a graphic novel. No outside frame.
1. Largest UPPER central panel: a breathtaking panoramic tropical harbor metropolis at sunset, tangerine pink sky, huge warm glowing sun, blue-green glass skyscrapers, looping elevated expressways winding over glittering water, palm trees. A crisply inked black pursuit helicopter banking against the sun, searchlight on. The city is the star.
2. Bold LOWER central panel: a wide, low, cherry-red, tuned 1990s Japanese street racing coupe in a powerful front three-quarter view, kicking out sideways, headlights bright, black windows, rubber smoke and sparks, chased by distant blue-and-red flashing police lights. Dynamic motion toward the left. Keep the entire car in frame within the middle-right of the picture, with its wheels above the bottom edge. Wet asphalt catches neon streaks.
3. UPPER RIGHT wedge: a completely different skyline, sunlit medieval fantasy citadel, tall spires on a lush green mountain ridge above waterfalls, billowing clouds against bright turquoise.
4. LOWER RIGHT wedge: a vibrant old port district at night, ornate Japanese tiled pagoda eaves above Filipino capiz-window shophouses, red Chinese lanterns, overhead power lines, pink neon reflections and a small chrome jeepney. No legible signage.
Style: premium 2D hand-inked action game key art. Confident variable-weight black contours, strong graphic silhouette design, beautifully painted cel shading in broad clean planes, selective halftone textures, atmospheric depth and luminous rim lights. Chunky, clear and iconic, rich detail without clutter. Chaotic street energy. Punchy sunsets, saturated coral and golden yellow electrified by cyan, teal and deep purple shadows. Edge to edge. No title, no letters, no numbers, no text, no logos, no watermark, no interface, no existing franchise assets or brands. No humans or animals, even tiny ones.
```

## Wordmark prompt

```text
Use case: logo-brand
Asset type: bespoke illustrated game title lettering on genuine transparent background. A compact and highly legible title lockup for an original, wild open-world street crime game, with hand-drawn sign-painter flair. The only text must read exactly "QUINCH THEFT AUTO 67". Spell Q U I N C H, T H E F T, A U T O, 6 7.
Design it in THREE tightly stacked rows. QUINCH is oversized and spans the entire top. THEFT on the second line, AUTO on the third, both aligned at the left and filling the left two thirds. A single very large energetic hand-brushed "67" occupies the right side next to THEFT and AUTO, spanning both lower rows. The digits must read as 67 once, with the 6 clearly closed. Together the shape of the whole wordmark is roughly 1.4 times wider than tall.
Typography: striking custom uppercase condensed block lettering with hefty squared-off strokes, angular corners, a shared slight upward tilt, forward italic slant and very tight spacing. The three words are warm bone-white, with sparse tiny distressed ink nicks. Thick carbon-black keylines and a short hard offset shadow accented by a thin turquoise extrusion for a tactile die-cut look. The digits "67" alone are contrasting, fast hand-brushed graffiti figures, dry paint streaks in a luminous golden yellow to vivid sunset-orange and vermilion gradient, with an emphatic fast brush underline sweeping from the 7. A few tiny ink flecks only at the brush tips. Design for clarity at 300px width. Flat bold screenprinted colour, confident edges. A unique title, no existing franchise logo. No emblems, badges, stars, illustrations, characters, scene, frame, or extra words. No background panel. No glow or soft drop shadow. Keep edges fully visible, centered, minimal transparent margin, no clipping.
```

<details>
<summary>Previous artwork</summary>

The built-in imagegen tool created [the previous backdrop](title-art/overlook.webp). It was encoded as WebP at quality 90.

### Prompt

Create an original immersive title-screen background painting for a fantasy open-world adventure game. Widescreen 2048x1152, full bleed, only the landscape art. A breathtaking high overlook at golden sunset. The left 38 percent is naturally in deep dark midnight blue-green shadow from the huge gnarled trunk, arching branches and leaves of an ancient oak, with a few subtle warm fireflies. Let the dark forest frame open onto a luminous vast valley across the middle and right. A shining winding river leads through rolling green meadows, a tiny old village of warm rooftops, fine arch bridges, and a distant slender ruined stone tower on a crag. Layers of beautiful misty blue mountains and expansive turquoise sky with great luminous peach-gold clouds and a few tiny soaring birds. A warm low sun just above the far mountains at 63 percent across. On a wildflower-covered rocky ledge at 77 percent across, a solitary small adult traveler, seen from behind with a windblown red-orange hooded cloak, leather satchel, tall simple wooden walking staff and boots, looking out at the vista. Traveler full figure from head to feet should occupy about 22 percent of the canvas height, head at 55 percent down, feet at 77 percent down. Lush detail, painterly textured brushwork and crisp silhouettes, tranquil yet adventurous. Premium hand-painted fantasy game key art, cinematic atmospheric perspective. Maintain an especially dark quiet area on the left for a menu to be added separately. No typography, borders, logos, text, UI or watermark anywhere.

</details>
