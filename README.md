# Trilhos

An interactive atlas of mainland Portugal’s PR and PRC routes and local walking trails published by municipalities, parishes and parks. At wider zooms, numbered markers cluster nearby mapped trails by their GPS positions. Select a cluster to jump to its detailed map or an individual marker to open its trail. At zoom level 11 terrain and available GPS tracks appear. Concelho boundaries remain visible and clickable. The hosted map shades [Mapzen elevation tiles on AWS](https://registry.opendata.aws/terrain-tiles/) and overlays roads, paths and place names from OpenStreetMap. The municipality map, route clusters, GPS tracks and a Lousã relief image also work offline by opening `dist/index.html`.

## Data

When researching trails, check [Enzonas](https://www.enzonas.com/) by district and municipality. Its route listings often link to official pamphlets. Follow those links and check the route name, distance and starting point against the atlas track before using a grade or walking time. Cite the original publisher when available.

Carrazeda de Ansiães reuses route numbers. The [Vale do Tua park directory](https://valedotua.pt/percursos-pedestres/) gives the technical details for São Lourenço, Senhor da Boa Morte and Foz-Tua. The Foz-Tua listing uses the park's circular classification and the main track ends about 75 m from its start. The park's prose and [Enzonas](https://www.enzonas.com/percursos-pedestres-nacionais-national-walking-trails/braganca/carrazeda-de-ansiaes) describe it as linear.

The [Douro nature guide, page 60](https://www.cm-murca.pt/cmmurca2020/uploads/writer_file/document/813/guia_natureza_pt.pdf#page=32) covers Castelo, the 12.7 km Carrazeda–Belver Fraga das Ferraduras loop and Vilarinho da Castanheira. The guide calls the latter Pala da Moura. Its starting location in the [Douro tourism guide](https://www.cm-murca.pt/cmmurca2020/uploads/writer_file/document/814/guia_douro_pt.pdf#page=26) and distance match the ZASNET track. The park's [9.6 km PR4 in Ribalonga](https://valedotua.pt/lista/pr4-crz-trilho-da-fraga-das-ferraduras/) follows a different route. The loop classifications for the four ZASNET routes come from the mapped tracks.

The 278 municipal polygons are drawn from DGT’s CAOP 2025. Trail counts exclude former routes and those flagged as unavailable. Shared entries count once in the mainland total and once in each municipality that lists them. The face beside OSM represents the wiki’s mapping score from 1/4 to 4/4. Unrated, 0/4 and unavailable (X) entries show a question mark. The indicator’s tooltip and accessible label give the exact status.

The December 2026 track collection includes municipal and parish networks, parks, regional tourism offices, [Turismo de Portugal](https://www.portuguesetrails.com/pt-pt) and [ICNF](https://sigservices.icnf.pt/server/rest/services/BDG/percursos_pedestres/MapServer/0). Where an official source could not supply a matching track, the atlas uses geometry from the corresponding OpenStreetMap hiking relation. These tracks credit [OpenStreetMap contributors under ODbL 1.0](https://www.openstreetmap.org/copyright). Every route option with geometry carries its source into the downloadable KML. Archived files link to the original publisher’s download captured by Arquivo.pt.

Offline geometry lives in one JavaScript bundle per municipality under `dist/tracks/`. Bundles load when a municipality is selected or its tracks are in view at zoom 11 or above. Records are keyed by code and full route name to distinguish options sharing a code. After updating a bundle, run `python3 scripts/build_track_index.py` to validate the records and refresh their geographic bounds and route marker positions. Trails without GPS geometry are available in the directory.

Additional municipal routes and variants are stored in `scripts/municipal-trails.json`. The importer matches them against wiki entries by OSM relation or normalized code and name, preserving wiki ratings and closure flags. Gondomar sources include the [municipal directory](https://visitgondomar.cm-gondomar.pt/ver-e-fazer/explorar-a-natureza-e-as-serras/) and the [municipal walking guide](https://visitgondomar.cm-gondomar.pt/wp-content/uploads/sites/6/2022/05/Percursos-Pedestres-e-Parques-Urbanos-de-Gondomar-PT.pdf).

Arouca’s 14 PR tracks come from the KMZ files linked by [Arouca Geopark](https://aroucageopark.pt/percursos/). PR1 returns to Senhora do Monte along the same approach shown in the park track. PR6 and PR15 retain the park’s separate segments. PR10’s duplicate line is included once. The Geopark’s closure notice for PR6, PR8 and PR10 was checked on 7 December 2026. Their detail pages and KML downloads link to the notice.

All nine Gondomar routes have offline tracks. Turismo de Gondomar published the [Linha de Midões (PR1)](https://pt.wikiloc.com/trilhas-trekking/pr1-gdm-linha-de-midoes-e-moinhos-de-jancido-54167131) and the [watermill variant (PR1.1)](https://pt.wikiloc.com/trilhas-trekking/pr1-1-gdm-variante-dos-moinhos-54170034) on Wikiloc. The remaining tracks use the park’s route coordinates preserved by Arquivo.pt for [Belói](https://arquivo.pt/wayback/20250913152831/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/24), its [winter alternative](https://arquivo.pt/wayback/20250913152856/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/25), [Minas de Antimónio e Ouro](https://arquivo.pt/wayback/20250913152916/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/26), [Castiçal](https://arquivo.pt/wayback/20250913152940/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/27), the [Covelo spur](https://arquivo.pt/wayback/20250913152956/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/28), the [São Pedro da Cova pools spur](https://arquivo.pt/wayback/20250913153016/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/30) and [Carqueja](https://arquivo.pt/wayback/20250913153033/https://dev-trailexplorer.primelayer.pt/detalhes/percurso/29).

Santa Maria da Feira’s PR1 follows the complete Caldas de São Jorge–Pigeiros–Nadais KMZ from the [municipality’s Rio Uíma guide](https://cm-feira.pt/rio-u%C3%ADma-caldas-de-s.-jorge). PR2 uses the track, distance and circular classification from the [Sãobartuíma route relation](https://www.openstreetmap.org/relation/19097582). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

Lousã’s PR1–PR10 and their numbered variants come from the [municipal walking network](https://cm-lousa.pt/atividades-municipais/desporto/rede-percursos-pedestres-da-lousa/). The [Foz de Arouce e Casal de Ermio parish guide](https://pr-fozdearouceecasaldeermio.pt/) covers PR11–PR13. Coimbra’s routes are listed in the [Torres do Mondego parish directory](https://www.jf-torresdomondego.pt/freguesia/8-roteiro-turistico/body) with technical details from Turismo Região de Coimbra.

Lousã’s 17 GPX tracks each have a sidebar thumbnail that uses the same geometry and zooms to that route. PR11–PR13 are approximate parish-map tracings and use dashed lines. To refresh the offline geometry from the existing Lousã trail map, run `python3 scripts/import_gpx.py 0607 ../lousa-trail-map/dist/routes.json`. This preserves GPX track segments and route points. Include the atlas name in a manifest when multiple options share a code.

Vila Nova de Gaia’s PR1 is mapped in the [Trilho do Rio Febros route relation](https://www.openstreetmap.org/relation/17637058). The 4.5 km linear itinerary is described in [Paulo Sousa Costa’s account of the trail](https://www.academia.edu/30313311/O_Trilho_do_Febros_um_percurso_que_a_Hist%C3%B3ria_revelou_).

Valongo’s PR1–PR6 use the Parque das Serras do Porto trail maps preserved by Arquivo.pt. The track bundle and exported KML credit each source map. The park’s individual leaflets provide distance, route type, duration and difficulty. PR6 in Valongo is the full Trilho de Silveirinhos. The separately listed São Pedro da Cova route in Gondomar is its swimming-pool spur.

Trail listings are adapted from [OpenStreetMap Wiki contributors](https://wiki.openstreetmap.org/wiki/Portugal/Percursos_Pedestres) under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). The atlas links the specific revision in its data dialog. Boundaries are simplified from the [Direção-Geral do Território](https://www.dgterritorio.gov.pt/cartografia/cartografia-tematica/caop). Surrounding coastlines come from [Natural Earth](https://www.naturalearthdata.com/). Shaded relief uses [Mapzen terrain tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

The municipality detail panel links to verified council, tourism or local park guides where available. The URLs are keyed by CAOP municipality code in `scripts/municipal-guides.json` and travel with the offline snapshot.

Each trail has one directory entry and a shareable sidebar overview. Numbered variants and stages join their matching parent in the same municipality. Named length options and approaches share an entry when their base code and trail name match. The Covelo spur has an explicit `parentCode` in `scripts/municipal-trails.json`. Counts use these groups. The circular filter includes groups with a listed circular option.

Selecting a route option or its map track opens the shared overview with that option’s own distance, difficulty, source links and available geometry. Existing links to individual variants open the corresponding option. Guide links in `scripts/official-trails.json` still match individual records by municipality, code and name.

Optional walking times and guide difficulty ratings are stored with their source URLs in `scripts/trail-details.json`, using the same municipality, code and name keys. Each field appears independently when the guide supplies it. The list and overview show an atlas grade from 1 (Very easy) to 5 (Very difficult). FCMP I–V map directly to 1–5, with III labelled Medium. Other one-based numeric scales use `1 + round(4 × (rating − 1) / (maximum − 1))`, with ties rounded upward. For example, 2/3 maps to 3/5. Low, low to moderate, moderate, moderate to high and high map to 1, 2, 3, 4 and 5 respectively. The overview also preserves the guide rating and its source.

An optional `atlasDifficulty` value from 1 to 5 overrides the automatic conversion for an individual route. The five Murtosa and eight Estarreja routes use 1 (Very easy) to reflect their flat terrain. Their official guide rating remains Easy.

A MIDE assessment with the minimum score of 1 in each of its four categories maps to 1 (Very easy). The source grade preserves all four component scores.
Where the guide describes a different distance or route shape, the record can specify that itinerary so the displayed estimate and route agree.

## Refresh the snapshot

Use Python 3.11 or newer. From this folder, run the following in a virtual environment.

```sh
python -m pip install -r scripts/requirements.txt
python scripts/build_atlas.py
```

The importer downloads the current article and the pinned CAOP edition. Passing `--cache DIRECTORY` reuses existing downloads for development. The optional `python scripts/build_relief.py` command regenerates the bundled terrain image.
