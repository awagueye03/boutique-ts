import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix, estTri, trierProduits,panierVersTexte, texteVersPanier } from "./outils.ts";
import type { Tri } from "./types.ts";
import {changerQuantite, ajouterAuPanier, retirerDuPanier, nombreArticles, resumeCommande,codeValide, quantiteDans } from "./panier.ts";
import type { Produit, LignePanier } from "./types.ts";

function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const messageVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");

let panier: LignePanier[] = [];
let codePromo = "";
const formPromo = trouver<HTMLFormElement>("#form-promo");
const champCode = trouver<HTMLInputElement>("#code");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLSpanElement>("#sous-total");
const zoneRemise = trouver<HTMLSpanElement>("#remise");
const zoneLivraison = trouver<HTMLSpanElement>("#livraison");

formPromo.addEventListener("submit", (event) => {
  event.preventDefault();
  codePromo = champCode.value;
  messagePromo.textContent = codeValide(codePromo)
    ? "Code TERANGA10 appliqué : 10 % de remise."
    : "Code inconnu.";
  afficherPanier();
});
let tri: Tri = "aucun";
const choixTri = trouver<HTMLSelectElement>("#tri");
choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    tri = choixTri.value;
    afficherCatalogue();
  }
});

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";
  const titre = document.createElement("h3");
  titre.textContent = produit.nom;
  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);
  const stock = document.createElement("p");
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = "Ajouter au panier";

  const reste = produit.stock - quantiteDans(panier, produit.id);
  if (produit.stock === 0) {
    stock.textContent = "Rupture de stock";
    bouton.textContent = "Épuisé";
    bouton.disabled = true;
  } else if (reste <= 0) {
    stock.textContent = "Tout le stock est dans votre panier";
    bouton.textContent = "Stock atteint";
    bouton.disabled = true;
  } else if (reste <= 3) {
    stock.textContent = 'Plus que ${reste} disponible(s)';
  } else {
    stock.textContent = 'En stock : ${reste}';
  }

  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });
  carte.append(titre, prix, stock, bouton);
  return carte;
}

function creerBouton(texte: string, action: () => void): HTMLButtonElement {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = texte;
  bouton.addEventListener("click", action);
  return bouton;
}

function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");
  const id = ligne.produit.id;
  const moins = creerBouton("-", () => {
    panier = changerQuantite(panier, id, -1);
    afficherPanier();
  });
  const plus = creerBouton("+", () => {
    panier = changerQuantite(panier, id, 1);
    afficherPanier();
  });
  plus.disabled = ligne.quantite >= ligne.produit.stock;
  const retirer = creerBouton("Retirer", () => {
    panier = retirerDuPanier(panier, id);
    afficherPanier();
  });
  li.append(moins, ` ${ligne.quantite} `, plus,
    ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `, retirer);
  return li;
}
function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const choix = filtreCategorie.value;
  return catalogue.filter((p) =>
    (choix === "toutes" || p.categorie === choix) &&
    p.nom.toLowerCase().includes(texte)
  );
}
function afficherCatalogue(): void {
  const produits = trierProduits(produitsAffiches(), tri);
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  const resume = resumeCommande(panier, codePromo);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
  compteur.textContent = String(nombreArticles(panier));
  messageVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;
  afficherCatalogue();
}

champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);
boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) {
    panier = [];
    afficherPanier();
    localStorage.setItem("boutique-panier", panierVersTexte(panier));
  }
});

afficherPanier();
panier = texteVersPanier(localStorage.getItem("boutique-panier"), catalogue);