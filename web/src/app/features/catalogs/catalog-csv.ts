import { blankProduct, CatalogIssue, DraftProduct, editableMoney, nextReference, parseMoney } from './catalog-draft';
export interface CsvImport {products?:DraftProduct[];issues:CatalogIssue[];summary:{added:number;updated:number;retained:number}}
interface CsvRow {cells:string[];line:number}
const formula=(value:string)=>/^[=+\-@]/.test(value.trimStart());
function parseRows(source:string):{rows:CsvRow[];issues:CatalogIssue[]}{
  const text=source.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n');const header=text.split('\n',1)[0]??'';const delimiter=(header.match(/;/g)?.length??0)>(header.match(/,/g)?.length??0)?';':',';
  const rows:CsvRow[]=[];const issues:CatalogIssue[]=[];let cells:string[]=[];let cell='';let quoted=false;let closed=false;let line=1;let start=1;
  const finish=()=>{cells.push(cell);if(cells.some(value=>value.trim()))rows.push({cells,line:start});cells=[];cell='';closed=false;start=line+1;};
  for(let index=0;index<text.length;index++){const char=text[index];if(quoted){if(char==='"'){if(text[index+1]==='"'){cell+='"';index++;}else{quoted=false;closed=true;}}else{cell+=char;if(char==='\n')line++;}continue;}
    if(char===delimiter){cells.push(cell);cell='';closed=false;continue;}if(char==='\n'){finish();line++;if(rows.length>15000){issues.push({field:'csv',row:line,message:'La hoja supera el máximo de filas admitido.'});break;}continue;}
    if(closed){if(!/\s/.test(char)){issues.push({field:'csv',row:line,message:'Hay texto después del cierre de comillas.'});break;}continue;}
    if(char==='"'){if(cell.trim()){issues.push({field:'csv',row:line,message:'Una comilla debe abrir la celda completa.'});break;}cell='';quoted=true;}else cell+=char;
  }
  if(quoted)issues.push({field:'csv',row:start,message:'Hay una celda con comillas sin cerrar.'});else if(cell||cells.length)finish();return {rows,issues};
}
export function importProductCsv(text:string,existing:DraftProduct[],exponent:number):CsvImport {
  const summary={added:0,updated:0,retained:0};const issues:CatalogIssue[]=[];const add=(row:number,message:string)=>issues.push({field:'csv',row,message});
  if(new TextEncoder().encode(text).length>1000000||text.includes('\0'))return {issues:[{field:'csv',message:'Usa un archivo CSV de texto UTF-8 de hasta 1 MB.'}],summary};
  const parsed=parseRows(text);if(parsed.issues.length)return {issues:parsed.issues,summary};if(!parsed.rows.length)return {issues:[{field:'csv',message:'La hoja está vacía.'}],summary};
  const columns=parsed.rows[0].cells.map(value=>value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
  if(new Set(columns).size!==columns.length)add(parsed.rows[0].line,'Hay cabeceras duplicadas.');
  if(columns.some(value=>!['codigo','producto','precio'].includes(value)))add(parsed.rows[0].line,'Solo se admiten las columnas codigo, producto y precio.');
  if(!columns.includes('producto')||!columns.includes('precio'))add(parsed.rows[0].line,'La cabecera debe incluir producto y precio.');
  if(issues.length)return {issues,summary};const data=parsed.rows.slice(1);if(!data.length)add(parsed.rows[0].line,'No hay productos para importar.');
  const products=structuredClone(existing.filter(product=>product.name.trim()||product.price.trim()||product.options.length));const initialIds=new Set(products.map(product=>product.id));const seen=new Set<string>();
  const reserved=[...initialIds,...data.map(row=>row.cells[columns.indexOf('codigo')]?.trim()).filter((value):value is string=>!!value)];
  for(const row of data){if(row.cells.length!==columns.length){add(row.line,'La cantidad de celdas no coincide con la cabecera. Si usas coma decimal, separa las columnas con punto y coma.');continue;}
    if(row.cells.some(formula)){add(row.line,'No se admiten fórmulas ni celdas que empiecen con =, +, - o @. Usa valores confirmados.');continue;}
    const value=(column:string)=>row.cells[columns.indexOf(column)]?.trim()??'';let id=value('codigo');const name=value('producto');if(!name||name.length>120){add(row.line,'El producto necesita un nombre de 1 a 120 caracteres.');continue;}
    if(id&&!/^[a-zA-Z0-9_-]{1,64}$/.test(id)){add(row.line,'El código debe contener de 1 a 64 letras ASCII, números, guiones o guiones bajos.');continue;}
    if(id&&seen.has(id)){add(row.line,'El código está repetido en esta hoja.');continue;}
    let price:string;try{price=editableMoney(parseMoney(value('precio'),exponent),exponent);}catch(error){add(row.line,(error as Error).message);continue;}
    if(!id){id=nextReference('product',reserved);reserved.push(id);}seen.add(id);const index=products.findIndex(product=>product.id===id);
    if(index>=0){products[index]={...products[index],name,price};summary.updated++;}else{products.push({...blankProduct(id),name,price});summary.added++;}
  }
  summary.retained=[...initialIds].filter(id=>!seen.has(id)).length;if(products.length>100)add(1,'La importación dejaría más de 100 productos en el catálogo.');return issues.length?{issues,summary}:{products,issues,summary};
}
export function productsToCsv(products:DraftProduct[]):string {
  const quote=(value:string)=>{if(formula(value))throw new Error('Hay una celda con un prefijo de fórmula. Revisa los nombres y códigos antes de descargar la hoja.');return /[;"\r\n]/.test(value)?`"${value.replace(/"/g,'""')}"`:value;};
  return '\ufeffcodigo;producto;precio\r\n'+products.map(product=>[product.id,product.name,product.price.replace(',','.')].map(quote).join(';')).join('\r\n')+'\r\n';
}
