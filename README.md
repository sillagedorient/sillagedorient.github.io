# Boutique de parfums

Site vitrine hébergé par GitHub Pages. Un parfum est mis à l'honneur chaque jour et donne sa couleur au site.

- `index.html` : le site
- `admin.html` : l'espace admin, qui enregistre dans ce dépôt
- `catalogue.json` : la boutique et les parfums
- `photos/` : les photos des parfums

## Mettre en ligne

Dans le dépôt : **Settings > Pages**, source « Deploy from a branch », branche `main`, dossier `/ (root)`.

## Se connecter à l'admin

1. Sur GitHub : **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. **Repository access** : « Only select repositories », puis ce dépôt uniquement.
3. **Permissions > Repository permissions > Contents** : « Read and write ».
4. Ouvrir `/admin.html` sur le site et coller la clé.

Ne jamais écrire cette clé dans un fichier du dépôt. En cas de doute, la supprimer sur GitHub et en créer une autre.

## Essayer sur son ordinateur

`python -m http.server 3000`, puis http://localhost:3000

## Modifier le code

Après un changement dans un fichier `.js` ou `.css`, augmenter le numéro `?v=` dans `index.html` et `admin.html`. Sans cela, les navigateurs peuvent mélanger ancienne et nouvelle version.
