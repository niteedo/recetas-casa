// Fotos de archivo con licencia libre (Wikimedia Commons), recortadas y reducidas.
// Se usan mientras la receta no tenga fotos propias.
const FOTOS = {
 "calamares-en-salsa": {
  "f": "calamares-en-salsa.jpg",
  "autor": "Juan Emilio Prades Bel",
  "lic": "CC BY 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:Guiso_de_calamares_con_salsa._Gastronom%C3%ADa_valenciana.jpg"
 },
 "garbanzos-con-langostinos": {
  "f": "garbanzos-con-langostinos.jpg",
  "autor": "Xemenendura",
  "lic": "CC BY-SA 3.0",
  "url": "https://commons.wikimedia.org/wiki/File:Garbanzos_con_gambas.jpeg"
 },
 "gazpacho-manchego": {
  "f": "gazpacho-manchego.jpg",
  "autor": "Carlesmari",
  "lic": "CC BY 3.0",
  "url": "https://commons.wikimedia.org/wiki/File:Gazpachos_Manchegos_Requena%27s_Style.JPG"
 },
 "sopa-mexicana": {
  "f": "sopa-mexicana.jpg",
  "autor": "Wikiwrimo",
  "lic": "CC BY-SA 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:Tortilla_Soup.jpg"
 },
 "berenjena-rellena": {
  "f": "berenjena-rellena.jpg",
  "autor": "Consell Comarcal del Baix Empordà",
  "lic": "CC BY-SA 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Alberg%C3%ADnia_farcida.jpg"
 },
 "albondigas": {
  "f": "albondigas.jpg",
  "autor": "Juan Emilio Prades Bel",
  "lic": "CC BY 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:Alb%C3%B3ndigas_de_carne_con_salsa_de_tomate_frito_(Espa%C3%B1a).jpg"
 },
 "red-curry-thai-noodles": {
  "f": "red-curry-thai-noodles.jpg",
  "autor": "Takeaway",
  "lic": "CC BY-SA 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:2014_1204_Khao_Soi_in_Chiang_Mai.jpg"
 },
 "ensalada-garbanzos-al-horno": {
  "f": "ensalada-garbanzos-al-horno.jpg",
  "autor": "Canbel",
  "lic": "CC BY-SA 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:Hummus_salad.jpg"
 },
 "guiso-ternera-y-tallarines": {
  "f": "guiso-ternera-y-tallarines.jpg",
  "autor": "benketaro",
  "lic": "CC BY 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Beef_stroganoff_with_pasta.jpg"
 },
 "pasta-gambas-picante-y-ajo": {
  "f": "pasta-gambas-picante-y-ajo.jpg",
  "autor": "Luca Nebuloni",
  "lic": "CC BY 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Spaghetti_with_agretti_and_shrimps_(33072545290).jpg"
 },
 "habitas-con-jamon-y-cherry": {
  "f": "habitas-con-jamon-y-cherry.jpg",
  "autor": "Jun",
  "lic": "CC BY-SA 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Broad_beans_and_ham_with_Malaga_wine,_Bar_Lo_Gueno,_Malaga.jpg"
 },
 "huevos-al-plato": {
  "f": "huevos-al-plato.jpg",
  "autor": "MyName (Pedroserafin)",
  "lic": "CC BY-SA 3.0",
  "url": "https://commons.wikimedia.org/wiki/File:Huevosalplato.jpg"
 },
 "poke": {
  "f": "poke.jpg",
  "autor": "Mojmir Churavy",
  "lic": "CC0",
  "url": "https://commons.wikimedia.org/wiki/File:Poke_Bowl_Losos_Zlaty_Klas_2025.jpg"
 },
 "sopa-de-ajo": {
  "f": "sopa-de-ajo.jpg",
  "autor": "Joy",
  "lic": "CC BY 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Sopa_de_Ajo_2.jpg"
 },
 "lentejas-con-chorizo": {
  "f": "lentejas-con-chorizo.jpg",
  "autor": "Jonathan Pincas from Leon, Spain",
  "lic": "CC BY 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Quick_Lentils_with_Chorizo_(7017166123).jpg"
 },
 "lentejas-pavo-y-calabaza": {
  "f": "lentejas-pavo-y-calabaza.jpg",
  "autor": "Whoisjohngalt",
  "lic": "CC BY-SA 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:Bowl_of_lentil_soup_with_green_and_red_lentils.jpg"
 },
 "garbanzos-feta-y-tomatitos": {
  "f": "garbanzos-feta-y-tomatitos.jpg",
  "autor": "Delicious Adventures",
  "lic": "CC BY 3.0",
  "url": "https://commons.wikimedia.org/wiki/File:Baked_feta_pasta.jpg"
 },
 "marmitako-de-atun": {
  "f": "marmitako-de-atun.jpg",
  "autor": "Núria Pueyo",
  "lic": "CC BY-SA 2.5",
  "url": "https://commons.wikimedia.org/wiki/File:Marmitako.JPG"
 },
 "guiso-de-ternera": {
  "f": "guiso-de-ternera.jpg",
  "autor": "Juan Emilio Prades Bel",
  "lic": "CC BY 4.0",
  "url": "https://commons.wikimedia.org/wiki/File:Estofado_de_ternera_con_patatas_nuevas._Ragout.jpg"
 },
 "cauliflower-rice": {
  "f": "cauliflower-rice.jpg",
  "autor": "Sharon Chen from Austin, United States",
  "lic": "CC BY 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Easy_Fried_Cauliflower_Rice-1_(31717741910).jpg"
 },
 "brocoli-atun-y-queso": {
  "f": "brocoli-atun-y-queso.jpg",
  "autor": "pelican from Tokyo, Japan",
  "lic": "CC BY-SA 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Potato_gratin_with_shrimp_and_broccoli_(379175770).jpg"
 },
 "noquis-pollo-y-espinacas": {
  "f": "noquis-pollo-y-espinacas.jpg",
  "autor": "Sharon",
  "lic": "CC BY-SA 2.0",
  "url": "https://commons.wikimedia.org/wiki/File:Grilled_gnocchi_with_red_pepper_cashew_cream,_2008.jpg"
 }
};
