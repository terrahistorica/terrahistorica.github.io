// Układanie krzyżówki w osobnym wątku, żeby strona edytora nie zamierała.
import { ulozKrzyzowke } from './uklad.js';
onmessage = e => postMessage(ulozKrzyzowke(e.data));
