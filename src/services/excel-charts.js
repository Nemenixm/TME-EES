// ExcelJS 4.x writes worksheets but does not expose a native chart API.
// Add standard OOXML chart/drawing parts to its completed .xlsx ZIP.
// The charts reference the existing statistics cells, not duplicated static images.
import JSZip from 'jszip';

const ns={
 a:'http://schemas.openxmlformats.org/drawingml/2006/main',
 c:'http://schemas.openxmlformats.org/drawingml/2006/chart',
 xdr:'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing',
 r:'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
 rel:'http://schemas.openxmlformats.org/package/2006/relationships',
};
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const nsAttr=(...keys)=>keys.map(k=>`xmlns:${k}="${ns[k]}"`).join(' ');
const text=(v,size=1200,bold=false)=>`<c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="es-ES" sz="${size}"${bold?' b="1"':''}/><a:t>${esc(v)}</a:t></a:r></a:p></c:rich></c:tx>`;
const labelStyle=(size,rotation=0)=>`<c:txPr><a:bodyPr rot="${rotation}"/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}"/></a:pPr><a:endParaRPr lang="es-ES"/></a:p></c:txPr>`;
const palette=['C54A0B','D97706','A95520'];
export function chartXml({name,rows},index=0){
 const end=rows.length+1,ref=`'${name.replaceAll("'","''")}'!`,cat=esc(ref+`$B$2:$B$${end}`),val=esc(ref+`$C$2:$C$${end}`);
 const cats=rows.map((r,i)=>`<c:pt idx="${i}"><c:v>${esc(r[1])}</c:v></c:pt>`).join('');
 const vals=rows.map((r,i)=>`<c:pt idx="${i}"><c:v>${Number(r[2])||0}</c:v></c:pt>`).join('');
 const categoryAxis=50000001,valueAxis=50000002;
 return xml+`<c:chartSpace ${nsAttr('c','a','r')}><c:lang val="es-ES"/><c:chart><c:title>${text(name+' · vehículos por barco',1600,true)}<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>Vehículos</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="${palette[index%palette.length]}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:cat><c:strRef><c:f>${cat}</c:f><c:strCache><c:ptCount val="${rows.length}"/>${cats}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>${val}</c:f><c:numCache><c:formatCode>0</c:formatCode><c:ptCount val="${rows.length}"/>${vals}</c:numCache></c:numRef></c:val></c:ser><c:dLbls><c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls><c:gapWidth val="80"/><c:axId val="${categoryAxis}"/><c:axId val="${valueAxis}"/></c:barChart><c:catAx><c:axId val="${categoryAxis}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${labelStyle(1000,-2700000)}<c:crossAx val="${valueAxis}"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:tickLblSkip val="1"/></c:catAx><c:valAx><c:axId val="${valueAxis}"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/><c:numFmt formatCode="0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="${categoryAxis}"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/><c:showDLblsOverMax val="0"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="E9D1BF"/></a:solidFill></a:ln></c:spPr></c:chartSpace>`;
}
const marker=(tag,col,row)=>`<xdr:${tag}><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
function drawingXml(name){return xml+`<xdr:wsDr ${nsAttr('xdr','a','c','r')}><xdr:twoCellAnchor editAs="oneCell">${marker('from',0,13)}${marker('to',10,36)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="${esc(name)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${ns.c}"><c:chart r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`;}
const relXml=(type,target)=>xml+`<Relationships xmlns="${ns.rel}"><Relationship Id="rId1" Type="${ns.r}/${type}" Target="${target}"/></Relationships>`;
const override=(path,type)=>`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`;
async function read(zip,path){const part=zip.file(path);if(!part)throw Error('Parte de Excel no encontrada: '+path);return part.async('string');}
function appendBeforeEnd(source,tag,addition){const end=`</${tag}>`;if(!source.includes(end))throw Error('XML de Excel no reconocido: '+tag);return source.replace(end,addition+end);}
export async function addStatisticsCharts(buffer,charts){
 const zip=await JSZip.loadAsync(buffer);
 let types=await read(zip,'[Content_Types].xml');
 for(const [index,chart] of charts.entries()){
  const id=chart.sheetId;if(!Number.isInteger(id)||id<1)throw Error('Hoja de estadísticas inválida');
  const n=index+1,sheet=`xl/worksheets/sheet${id}.xml`,sheetRels=`xl/worksheets/_rels/sheet${id}.xml.rels`,drawing=`xl/drawings/eesStats${n}.xml`,chartPath=`xl/charts/eesStats${n}.xml`;
  const content=await read(zip,sheet);
  // These are newly generated plain worksheets. Never overwrite an existing drawing or relationship.
  if(zip.file(sheetRels)||/<(?:\w+:)?drawing\b/.test(content)||zip.file(drawing)||zip.file(chartPath))throw Error('La hoja de estadísticas ya contiene elementos gráficos');
  zip.file(sheet,appendBeforeEnd(content,'worksheet',`<drawing ${nsAttr('r')} r:id="rId1"/>`));
  zip.file(sheetRels,relXml('drawing',`../drawings/eesStats${n}.xml`));
  zip.file(drawing,drawingXml(chart.name));
  zip.file(`xl/drawings/_rels/eesStats${n}.xml.rels`,relXml('chart',`../charts/eesStats${n}.xml`));
  zip.file(chartPath,chartXml(chart,index));
  types=appendBeforeEnd(types,'Types',override(drawing,'drawing')+override(chartPath,'drawingml.chart'));
 }
 zip.file('[Content_Types].xml',types);
 return zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'});
}
