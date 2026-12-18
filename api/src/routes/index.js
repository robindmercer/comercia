const { Router } = require('express');
const usuario  = require("./usuario");
const producto = require("./producto")
const productolang = require("./productoLang")
const cliente = require("./cliente")
const inventario = require("./inventario")
const inventariomov = require("./inventariomov")
const direccion =  require("./direccion")
const contrato =  require("./contrato")

const admin = require("./admin");
const perfil = require("./perfil");
const Status = require("./status");
const perfilMenu = require("./perfilMenu");
const menu  = require("./usuariomenu");
const usuariostatus  = require("./usuariostatus");
//const menu  = require("./menu");
const tabla =require("./tablas")
const materiaprima = require("./materiaprima")
// const factura =require("./factura")
const factcond =require("./factcond")
const factdet =require("./factdet")
// const email = require('./send_mail')
const facturaMP =require("./facturaMP") // Materias primas utilizadas en una factura 
const condiciones = require("./condiciones") // condiciones generales de fecturacion 
const cotizacion =require("./cotizacion")
const cotizaciondet =require("./cotizaciondet")
const cotizacioncond =require("./cotizacioncond")
const comentario = require("./comentario")
const canal = require("./canal")
const canaloc = require("./canaloc")
const canaltab = require("./canaltab")
const canalgtos = require("./canalgtos")
const canaltabgtos = require("./canaltabgtos")
const contratosPlantillas = require("./contratos_plantillas")
// const facturacom = require("./facturacom")

const log = require ("./log")
const upload = require("./upload")
const ticket = require("./ticket")
const compra = require("./compra")
const compania = require("./compania")
const companiacuenta = require("./companiacuenta")
const mailer = require("./mailer")
const imagen = require("./imagen")
const router = Router();
// Send Email
router.use('/mailer', mailer)
// perfil
router.use('/perfil', perfil);
// perfilmenu
router.use('/perfilMenu', perfilMenu);
// Admin
router.use('/admin', admin);
// Usuario
router.use('/usuario', usuario);
// Producto
router.use('/producto', producto);
// Producto Lanf
router.use('/productolang', productolang);
// menu
router.use('/menu', menu);
// usuariostatus
router.use('/usuariostatus', usuariostatus);
// status
router.use('/status', Status);
// tablas
router.use('/tabla', tabla);
// cliente
router.use('/cliente', cliente);
router.use('/inventario', inventario);
router.use('/inventariomov', inventariomov);
// direccion 
router.use('/direccion', direccion);
// materiaprima
router.use('/materiaprima', materiaprima);
// factura
router.use('/factura', require("./factura"));
// factdet
router.use('/factdet', factdet);


router.use('/facturaMP',facturaMP);             //facturaMP
router.use('/condiciones',condiciones);         //condiciones
router.use('/cotizacion',cotizacion)            // Cotizaciones 
router.use('/cotizaciondet',cotizaciondet)      // CotizacionesDet
router.use('/cotizacioncond',cotizacioncond)      // CotizacionesDet
router.use('/log',log)                          //Log 
router.use('/upload',upload)
router.use('/contrato',contrato)
router.use('/comentario',comentario)
router.use('/factcond',factcond)
router.use('/ticket',ticket)
router.use('/compra',compra)
router.use('/compania',compania)
router.use('/imagen',imagen)
router.use('/statusworkflow', require('./statusworkflow')) // Status Workflow
router.use('/companiacuenta', companiacuenta) // Compañia Cuenta
router.use('/canal', canal) // Canal
router.use('/canaloc', canaloc) // CanalOC  
router.use('/canalocMark', require('./canalocMark')) // CanalOC Marketing
router.use('/canalocfac', require('./canalocfac')) // Actualizar factura de CanalOC
router.use('/canaltab', canaltab) // CanalTab
router.use('/canalcategoria', require('./canalcategoria')) // CanalCategoria
router.use('/canalgtos', canalgtos) // CanalGtos
router.use('/canaltabgtos', canaltabgtos) // CanalTab
router.use('/contratos_plantillas', contratosPlantillas) // Contratos Plantillas
// router.use('/cocina', require('./cocina')) // Cocina

module.exports = router;
