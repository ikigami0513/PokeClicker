// The souvenirs of the zones, written by hand. A souvenir is saved under the ids of its region and
// of its biome: never change them.
import { ZONES } from "./biomes.ts";
import type { BiomeId, RegionId } from "./biomes.ts";
import type { Souvenir } from "./types.ts";

/** Name and description, in French */
type SouvenirTexts = readonly [string, string];

/** Only Kanto has a sea. */
type RegionTexts = Record<Exclude<BiomeId, "sea">, SouvenirTexts> & { sea?: SouvenirTexts };

const TEXTS_BY_REGION: Record<RegionId, RegionTexts> = {
  kanto: {
    meadow: ["Fleur pressée de Kanto", "Cueillie dans les hautes herbes des premières routes."],
    forest: ["Lanterne de sous-bois", "Éclaire les sentiers moussus à travers les grands chênes."],
    shore: ["Coquille nacrée de Kanto", "Ramassée à marée basse le long des plages de sable fin."],
    city: ["Billet de ligne express", "Souvenir poinçonné d'une traversée des grandes avenues."],
    cave: ["Quartz rouge de Kanto", "Cristal trouvé au détour d'un tunnel souterrain."],
    mountain: ["Fanion du plateau rocheux", "Planté face au vent sur les hauteurs escarpées."],
    sea: ["Bouteille des mers de Kanto", "Flacon salé ayant dérivé entre les îles du grand large."],
  },
  johto: {
    meadow: ["Pétale doré de Johto", "Fleur séchée gardant l'éclat d'un matin d'automne."],
    forest: [
      "Lanterne de papier laqué",
      "Suspendue près des vieux sanctuaires cachés sous les arbres.",
    ],
    shore: ["Coquillage des tourbillons", "Poli par les courants vifs qui bordent la côte."],
    city: ["Ticket de tramway ancien", "Billet jauni des quartiers aux toits de bois traditionnels."],
    cave: ["Ambre souterrain de Johto", "Fragment chaleureux extrait des galeries profondes."],
    mountain: ["Fanion des cimes d'argent", "Souvenir d'une ascension dans la brume des sommets."],
  },
  hoenn: {
    meadow: ["Hibiscus séché de Hoenn", "Fleur tropicale pressée au retour d'une longue marche."],
    forest: ["Lanterne de la canopée", "Petites lueurs suspendues entre les cabanes perchées."],
    shore: ["Coquille corail de Hoenn", "Laisse entendre le ressac chaud des eaux turquoise."],
    city: ["Billet du téléphérique", "Gardé en poche après un trajet au-dessus des toits."],
    cave: ["Géode turquoise de Hoenn", "Éclat minéral découvert dans une cavité humide."],
    mountain: ["Fanion du cratère fumant", "Tissu roussi par les cendres des pentes volcaniques."],
  },
  sinnoh: {
    meadow: ["Gentiane pressée de Sinnoh", "Fleur délicate des vallées fraîches et venteuses."],
    forest: ["Lanterne des conifères", "Guide les voyageurs dans la brume des sapinières."],
    shore: ["Coquille striée du nord", "Déposée par les vagues sur les berges d'un grand lac."],
    city: ["Ticket de grand boulevard", "Souvenir d'une halte dans une métropole animée."],
    cave: ["Améthyste polaire de Sinnoh", "Cristal froid scintillant dans les souterrains profonds."],
    mountain: ["Fanion du pic enneigé", "Claque au sommet de la plus haute chaîne de la région."],
  },
  unova: {
    meadow: [
      "Myosotis sous verre d'Unys",
      "Cueilli au moment où les saisons changent sur les plaines.",
    ],
    forest: ["Lanterne des clairières", "Petite lampe accrochée à la lisière des bois paisibles."],
    shore: ["Coquille de la baie d'Unys", "Trouvée sous les grands ponts suspendus face au port."],
    city: [
      "Billet de métro d'Unys",
      "Poinçonné lors d'une correspondance entre deux gratte-ciel.",
    ],
    cave: ["Cristal chargé d'Unys", "Prisme vibrant d'une légère charge statique."],
    mountain: [
      "Fanion des crêtes venteuses",
      "Souvenir d'un passage sur les cols balayés par les rafales.",
    ],
  },
  kalos: {
    meadow: ["Fleur de lin de Kalos", "Parfume encore le carnet de voyage où elle a séché."],
    forest: ["Lanterne en fer forgé", "Finement travaillée pour éclairer les allées ombragées."],
    shore: ["Coquillage de la côte bleue", "Coquille élégante glanée au pied des falaises claires."],
    city: ["Ticket des grands cafés", "Conservé après une pause sur une avenue pavée."],
    cave: [
      "Prisme miroir de Kalos",
      "Facettes translucides renvoyant la lumière en arc-en-ciel.",
    ],
    mountain: ["Fanion des cols alpins", "Brodé aux couleurs d'un chalet d'altitude."],
  },
  alola: {
    meadow: ["Fleur d'été d'Alola", "Corolle lumineuse cueillie dans un pré ensoleillé."],
    forest: ["Lanterne en bambou tressé", "Diffuse une lueur douce au cœur de la jungle humide."],
    shore: [
      "Nacre des lagons d'Alola",
      "Coquillage chatoyant ramassé sur une plage de sable blanc.",
    ],
    city: ["Billet de navette insulaire", "Souvenir d'une traversée en ferry d'une île à l'autre."],
    cave: ["Cristal de lave d'Alola", "Roche aux reflets brillants, née de la lave."],
    mountain: [
      "Fanion du sommet sacré",
      "Flotte au-dessus des nuages sur les hauteurs de l'archipel.",
    ],
  },
  galar: {
    meadow: [
      "Églantine de Galar",
      "Petite fleur pourpre cueillie au cœur des grandes plaines.",
    ],
    forest: ["Lanterne de la lande boisée", "Perce le brouillard épais des bois anciens."],
    shore: [
      "Coquille des marées de Galar",
      "Trouvée sur une grève fraîche balayée par les embruns.",
    ],
    city: ["Ticket de train des stades", "Billet commémoratif d'une journée de grande affluence."],
    cave: ["Fluorite rosée de Galar", "Cristal veiné aux reflets rosés des galeries minières."],
    mountain: ["Fanion des hauts plateaux", "Tissu épais rapporté des crêtes battues par le froid."],
  },
  paldea: {
    meadow: [
      "Fleur d'oranger de Paldea",
      "Délicate fleur séchée des collines baignées de soleil.",
    ],
    forest: ["Lanterne d'oliveraie", "Petite lampe en terre cuite des sentiers champêtres."],
    shore: ["Coquillage doré de Paldea", "Ramassé sur les criques chaudes bordant la côte."],
    city: [
      "Billet de la place centrale",
      "Souvenir tamponné au pied des grands escaliers de pierre.",
    ],
    cave: [
      "Cristal irisé de Paldea",
      "Éclat minéral aux mille reflets trouvé dans les profondeurs.",
    ],
    mountain: ["Fanion de la cordillère", "Planté au sommet des montagnes surplombant la région."],
  },
};

/** One per zone, in the order in which the zones open */
export const souvenirs: readonly Souvenir[] = ZONES.map(({ region, biome }) => {
  const texts = TEXTS_BY_REGION[region][biome];
  if (texts === undefined) throw new Error(`Missing souvenir: ${region}, ${biome}`);
  const [name, description] = texts;
  return { id: `${region}-${biome}`, region, biome, name, description };
});
