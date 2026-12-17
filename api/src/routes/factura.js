//****************/
// Factura
//****************/
const { Router, response } = require("express");
//const { Factura } = require('../db')
const router = Router();

require("dotenv").config();
const { Sequelize, QueryTypes } = require("sequelize");
const fs = require("fs");
const path = require("path");
const { DB_USER, DB_PASSWORD, DB_HOST, DB_DATABASE, DB_PORT } = process.env;

const seq = new Sequelize(
   `postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_DATABASE}`,
   {
      logging: false, // set to console.log to see the raw SQL queries
      native: false, // lets Sequelize know we can use pg-native for ~30% more speed
   },
);
router.get("/marketingROI", async function (req, res, next) {
   try {
      sql = `SELECT
    c.codcanal AS canal,canaltab.descripcion AS canal_descripcion,
    TO_CHAR(c.fecha AT TIME ZONE 'UTC', 'MM/YYYY') AS mes,
    c.presupuesto,
    COALESCE(o.tipo,'') as tipo,
    COALESCE(o.consumo,0) as consumo,
    COALESCE(o.moneda,0) as moneda,
     COALESCE(round(o.dias,0),0) as dias,
    CASE
        WHEN c.presupuesto > 0 THEN
            ROUND(
                (COALESCE(c.presupuesto / o.consumo, 0 )) * 100,
                0
            )
        ELSE 0
    END AS porcentaje_consumido
FROM canal c
LEFT JOIN (
    SELECT
        can_id,
        TO_CHAR(fechacontacto AT TIME ZONE 'UTC', 'MM/YYYY') AS mes,
        CASE
        WHEN enganche > 0 THEN
            SUM(COALESCE(enganche, 0))
        else 
            SUM(COALESCE(total, 0)) 
        end as consumo,        
        CASE
        WHEN enganche > 0 THEN
            'Enganche'
        else 
            'Total'
        end as tipo,
        moneda,
       avg(dias) as dias
    FROM canaloc
    GROUP BY
        can_id,
        TO_CHAR(fechacontacto AT TIME ZONE 'UTC', 'MM/YYYY'),
        enganche,
        total,
        moneda
) o
    ON o.can_id = c.codcanal
    AND o.mes = TO_CHAR(c.fecha AT TIME ZONE 'UTC', 'MM/YYYY')
join canaltab on canaltab.id = c.codcanal
ORDER BY
    c.fecha,
    c.codcanal;`;
      const result = await seq.query(sql, { type: QueryTypes.SELECT });
      res.json(result);
   } catch (error) {
      console.log(error);
      res.status(500).json({ error: "Internal Server Error" });
   }
});

router.get("/marketing", async function (req, res, next) {
   try {
      sql = `select json_build_object(
             'cia_id', f.cia_id,
             'cli_id', f.cli_id,
             'cod_status', f.cod_status,
             'fecha', c.fecha,
             'id', f.id,
             'moneda', f.moneda,
             'nombre', cl.nombre,
             'observ', c.observ,
             'status', f.cod_status,
             'subtotal', f.subtotal,
             'iva', f.iva,
             'total', f.total,
             'dhl', f.dhl,
             'vencimiento', c.vencimiento,
             'vendedor', c.vendedor,
             'cliname', cl.nombre,
             'cliapellido', cl.apellido,
             'clirazsoc', cl.razsoc,
             'financieros', (
                 select json_agg(
                     json_build_object(
                         'cot_id', cc.cot_id,
                         'cond_id', cc.cond_id,
                         'descuento', cc.descuento,
                         'enganche', cc.enganche,
                         'meses', cc.meses,
                         'interes', cc.interes,
                         'nombre', o.nombre,
                         'pagos', cc.pagos,
                         'totalfinanciado', cc.totalfinanciado
                     )
                 )
                 from cotizacioncond cc
                 join condiciones o on o.id = cc.cond_id
                 where cc.cot_id = f.cot_id
                   and cc.seleccionado = 'S'
             ),
             'canaloc', (
                 select json_agg(
                     json_build_object(
                         'can_id', t3.can_id,
                         'fechacanal', t4.fecha,
                         'description', ta.descripcion,
                         'fechacontacto', t3.fechacontacto,
                         'presupuesto', t4.presupuesto,
                         'dias', t3.dias
                     )
                 )
                   from facturas f_canaloc
                   left join canaloc t3 on t3.fac_id = f_canaloc.id
                   left join canal t4 on t4.id = t3.can_id
                        join canaltab ta on ta.id = t3.can_id
                   where f_canaloc.id = f.id
             ),
             'monedas', (
                 select json_agg(
                     json_build_object(
                         'cod', t2.cod,
                         'description', t2.description
                     )
                 )
                 from tabla t2
                 where t2.id = 8
                   and t2.cod = f.moneda
             ),
             'compania', (
                 select json_agg(
                     json_build_object(
                         'cod', co.id,
                         'description', co.razsoc
                     )
                 )
                 from compania co
                  where co.id = f.cia_id
             )
         ) as facturas
         from facturas f
         join clientes cl on cl.id = f.cli_id
         // left join direccion d on d.orden = f.dir_id and d.cli_id = f.cli_id
         join cotizacion c on c.id = f.cot_id
         where f.cod_status in (6,7,8,10,13,14)
         order by c.fecha desc, f.id desc
         `;
      console.log("sql: ", sql);

      const records = await seq.query(sql, {
         //logging: console.log,
         type: QueryTypes.SELECT,
      });
      //console.log('records: ', records);
      res.send(records);
   } catch (error) {
      console.log(error);
   }
});

router.get("/cab", async function (req, res, next) {
   const { id } = req.query;
   if (id) {
      try {
         sql = `select json_build_object(
             'cia_id', f.cia_id,
             'cli_id', f.cli_id,
             'cod_status', f.cod_status,
             'dhl', f.dhl,
             'direccion', c.direccion,
             'email', c.email,
             'fecha', c.fecha,
             'id', f.id,
             'idioma', f.idioma,
             'iva', f.iva,
             'rfc_cod', cl.rfc_cod,
             'moneda', f.moneda,
             'nombre', c.nombre,
             'observ', c.observ,
             'status', f.cod_status,
             'telefono', cl.movil,
             'oficial', cl.oficial,
             'subtotal', f.subtotal,
             'total', f.total,
             'vencimiento', c.vencimiento,
             'vendedor', c.vendedor,
             'calle',d.calle,
             'localidad',d.localidad,
             'cp',d.cp,
             'ciudad',d.ciudad,
             'pais',d.pais,
             'userciaid', 1,
             'cliname', cl.nombre,
             'cliapellido', cl.apellido,
             'clirazsoc', cl.razsoc,
             'productos', (
                 select json_agg(
                     json_build_object(
                         'cantidad', d.cantidad,
                         'description', p.description,
                         'prod_id', d.prod_id,
                         'descuento', d.descto,
                         'id_interno', p.id_interno,
                         'name', p.name,
                         'orden', p.orden,
                         'precio', d.precio,
                         'total', d.total,
                         'image_url', p.image_url,
                         'nameENG', COALESCE(l.name, 'n/a'),
                         'descriptionENG', COALESCE(l.description, 'n/a')
                     )
                 )
                 from factdet d
                 join productos p on p.id = d.prod_id
                 left join productolang l on l.id = p.id
                 where d.fac_id = f.id
             ),
             'financieros', (
                 select json_agg(
                     json_build_object(
                         'cot_id', cc.cot_id,
                         'cond_id', cc.cond_id,
                         'descuento', cc.descuento,
                         'enganche', cc.enganche,
                         'meses', cc.meses,
                         'interes', cc.interes,
                         'nombre', o.nombre,
                         'pagos', cc.pagos,
                         'totalfinanciado', cc.totalfinanciado
                     )
                 )
                 from cotizacioncond cc
                 join condiciones o on o.id = cc.cond_id
                 where cc.cot_id = f.cot_id
                   and cc.seleccionado = 'S'
             ),
             'ivas', (
                 select json_agg(
                     json_build_object(
                         'cod', t3.cod,
                         'description', t3.description,
                         'valor', t3.valor
                     )
                 )
                 from tabla t3
                 where t3.id = 1
                   and t3.cod = 1
             ),
             'monedas', (
                 select json_agg(
                     json_build_object(
                         'cod', t2.cod,
                         'description', t2.description
                     )
                 )
                 from tabla t2
                 where t2.id = 8
                   and t2.cod = f.moneda
             )
         ) as facturas
         from facturas f
         join clientes cl on cl.id = f.cli_id
         join direccion d on d.orden = f.dir_id and d.cli_id = f.cli_id
         join cotizacion c on c.id = f.cot_id
         where f.id = ${id};
         `;
         console.log("sql: ", sql);

         const records = await seq.query(sql, {
            //logging: console.log,
            type: QueryTypes.SELECT,
         });
         //console.log('records: ', records);
         res.send(records);
      } catch (error) {
         console.log(error);
      }
   } else {
      console.log("No id provided for /cab");
   }
});

router.get("/", async function (req, res, next) {
   try {
      sql = "select f.id,to_char(f.fecha,'dd/mm/yyyy') as fecha,f.subtotal,";
      sql += " f.iva,f.total,f.cli_id,t.description as stsdes,";
      sql += " c.nombre,f. cod_status,f. observ, f.moneda,f.idioma,";
      // sql +=  " coalesce(fc.descuento,0)  fde,coalesce(fc.enganche,0) fen, ";
      // sql +=  " coalesce(fc.meses,0) fme,coalesce(fc.interes,0) finter,";
      // sql +=  " coalesce(con.descuento,0) de, coalesce(con.enganche,0) en, ";
      // sql +=  " coalesce(con.meses,0) me,coalesce(con.interes,0) inter,stsprod.sts,";
      sql += " now() as Hoy";
      sql += " from facturas f";
      sql += " join clientes c           on c.id = f.cli_id";
      sql += " join tabla   t            on t.id = 6 and t.cod = f.cod_status";
      // sql +=  " left join factcond fc     on fc.fac_id = f.id";
      // sql +=  " left join condiciones con on con.id = fc.cond_id";
      sql += " join (select fa.fac_id,avg(p.cod_status) sts";
      sql += "     from factdet fa";
      sql += "     join productos p on p.id = fa.prod_id ";
      sql += "     group by fa.fac_id";
      sql += "  ) stsprod on stsprod.fac_id = f.id";
      sql += " order by f.id";

      const records = await seq.query(sql, {
         //logging: console.log,
         type: QueryTypes.SELECT,
      });
      res.send(records);
   } catch (error) {
      console.log(error);
   }
});

router.get("/bckp", async function (req, res, next) {
   try {
      sql = "select * from facturas";
      const records = await seq.query(sql, {
         //logging: console.log,
         type: QueryTypes.SELECT,
      });
      res.send(records);
   } catch (error) {
      console.log(error);
   }
});

// Listado de materias primas a solicitar
router.get("/mail", async function (req, res, next) {
   const { id } = req.query;
   if (id) {
      try {
         sql = "select fd.fac_id,fd.prod_id,fd.cantidad,pr.name, ";
         sql += " mp.name Id, ";
         sql += " mp.description,fd.cantidad*pm.cantidad total_Mp ";
         sql += " from facturas f ";
         sql += " join factdet fd on fd.fac_id = f.id ";
         sql += " join productos pr on pr.id = fd.prod_id ";
         sql += " join prodmp    pm on pm.prod_id  = fd.prod_id ";
         sql += " join materiaprima mp on mp.name = pm.mp_name ";
         sql += " where fd.fac_id = " + id;

         const records = await seq.query(sql, {
            //logging: console.log,
            type: QueryTypes.SELECT,
         });
         //console.log('records: ', records);
         res.send(records);
      } catch (error) {
         console.log(error);
      }
   }
});
/*
sql = sql + " where doc_id = :doc_id and tipo_id = :tipo_id order by fecha desc";
const records = await seq.query(sql, {
  replacements: { doc_id, tipo_id },
  type: QueryTypes.SELECT,
});
*/
router.get("/graf", async function (req, res, next) {
   console.log("Graf req.body: ", req.query);
   try {
      const { fDesde, fHasta, tabla } = req.query;
      sql =
         "select moneda,(date_part('year', f.fecha::DATE) *100) + date_part('month',f.fecha::DATE) Periodo,";
      sql +=
         " COALESCE(sum(f.total) filter (where cod_status <= 5),0) as NoLib,";
      sql += " COALESCE(sum(f.total) filter (where cod_status > 5),0) as Lib,";
      sql +=
         " COALESCE(count(f.id) filter (where cod_status <= 5),0) as NoLibC,";
      sql += " COALESCE(count(f.id) filter (where cod_status > 5),0) as LibC";
      sql += " from " + tabla + " f";
      sql += " where  to_char(fecha::DATE, 'YYYY-MM-DD') >= :fDesde";
      sql += " and   to_char(fecha::DATE, 'YYYY-MM-DD') <= :fHasta";
      sql += " group by moneda,Periodo";
      sql += " order by moneda,Periodo";

      const records = await seq.query(sql, {
         replacements: { fDesde, fHasta },
         logging: console.log,
         type: QueryTypes.SELECT,
      });
      console.log("records: ", records);
      res.send(records);
   } catch (error) {
      console.log(error);
   }
});

router.get("/:iduser", async function (req, res, next) {
   const { iduser } = req.params;
   try {
      sql = "select f.id,to_char(f.fecha,'dd/mm/yyyy') as fecha,f.subtotal,";
      sql += " f.iva,f.total,f.cli_id,t.description as stsdes,";
      sql += " c.nombre,f. cod_status,f. observ, f.moneda,f.idioma,f.cot_id,";
      // sql +=  " coalesce(fc.descuento,0)  fde,coalesce(fc.enganche,0) fen, ";
      // sql +=  " coalesce(fc.meses,0) fme,coalesce(fc.interes,0) finter,";
      // sql +=  " coalesce(con.descuento,0) de, coalesce(con.enganche,0) en, ";
      // sql +=  " coalesce(con.meses,0) me,coalesce(con.interes,0) inter,stsprod.sts,";
      sql += " now() as Hoy";
      sql += " from facturas f";
      sql += " join clientes c           on c.id = f.cli_id";
      sql += " join tabla   t            on t.id = 6 and t.cod = f.cod_status";
      // sql +=  " left join factcond fc     on fc.fac_id = f.id";
      // sql +=  " left join condiciones con on con.id = fc.cond_id";
      sql += " join (select fa.fac_id,avg(p.cod_status) sts";
      sql += "     from factdet fa";
      sql += "     join productos p on p.id = fa.prod_id ";
      sql += "     group by fa.fac_id";
      sql += "  ) stsprod on stsprod.fac_id = f.id";
      sql += " join usuarios u on u.usr_id = '" + iduser + "'";
      sql += " join usuariostatus us on us.usrid = '" + iduser + "'";
      sql += "                      and us.cod_status = f.cod_status";
      sql += "                      and us.tipo = 'OC'";
      // sql += " where u.cia_id =f.cia_id";
      sql += " order by f.id desc";

      const records = await seq.query(sql, {
         logging: console.log,
         type: QueryTypes.SELECT,
      });
      res.send(records);
   } catch (error) {
      console.log(error);
   }
});

router.put("/stat", async function (req, res, next) {
   const { doc_id, tipo_id, usr_id, cod_status, observ } = req.body;
   const facturaId = Number(doc_id);
   const nuevoStatus = Number(cod_status);

   if (!Number.isInteger(facturaId) || facturaId <= 0 || !Number.isInteger(nuevoStatus)) {
      return res.status(400).json({ message: "doc_id y cod_status son obligatorios" });
   }

   let transaction;
   try {
      transaction = await seq.transaction();

      const facturas = await seq.query(
         "select id, cod_status from facturas where id = :facturaId for update",
         {
            replacements: { facturaId },
            transaction,
            type: QueryTypes.SELECT,
         },
      );

      if (facturas.length === 0) {
         await transaction.rollback();
         return res.status(404).json({ message: "No existe la factura" });
      }

      if (nuevoStatus === 9) {
         if (Number(facturas[0].cod_status) !== 8) {
            await transaction.rollback();
            return res.status(409).json({ message: "La factura debe estar en estado 8 para reponer el stock" });
         }

         const descuentos = await seq.query(
            `select mp_name, cantidad
             from factura_mp_stock
             where fac_id = :facturaId and repuesto = false
             for update`,
            {
               replacements: { facturaId },
               transaction,
               type: QueryTypes.SELECT,
            },
         );

         if (descuentos.length === 0) {
            await transaction.rollback();
            return res.status(409).json({
               message: "No hay descuentos de pasomanufactura registrados para esta factura",
            });
         }

         for (const { mp_name, cantidad } of descuentos) {
            const materiasPrimas = await seq.query(
               `update materiaprima
                set stock = stock + :cantidad
                where name = :mp_name
                returning name`,
               {
                  replacements: { cantidad, mp_name },
                  transaction,
                  type: QueryTypes.SELECT,
               },
            );

            if (materiasPrimas.length === 0) {
               throw new Error(`No existe la materia prima ${mp_name} para reponer`);
            }
         }

         await seq.query(
            "update factura_mp_stock set repuesto = true where fac_id = :facturaId and repuesto = false",
            {
               replacements: { facturaId },
               transaction,
               type: QueryTypes.UPDATE,
            },
         );
      }

      await seq.query(
         "update facturas set cod_status = :nuevoStatus where id = :facturaId",
         {
            replacements: { nuevoStatus, facturaId },
            transaction,
            type: QueryTypes.UPDATE,
         },
      );

      await seq.query(
         `insert into logs (doc_id, tipo_id, usr_id, cod_status, observ, fecha)
          values (:facturaId, :tipo_id, :usr_id, :nuevoStatus, :observ, now())`,
         {
            replacements: {
               facturaId,
               tipo_id,
               usr_id,
               nuevoStatus,
               observ: observ || "",
            },
            transaction,
            type: QueryTypes.INSERT,
         },
      );

      if (nuevoStatus === 1) {
         await seq.query(
            "update cotizacion set cod_status = 1 where id = (select cot_id from facturas where id = :facturaId)",
            {
               replacements: { facturaId },
               transaction,
               type: QueryTypes.UPDATE,
            },
         );
      }

      await transaction.commit();
      return res.status(200).json({ message: "OK" });
   } catch (error) {
      if (transaction && !transaction.finished) {
         await transaction.rollback();
      }
      console.log("Error", error);
      return res.status(500).json({ message: "Error al actualizar el estado de la factura" });
   }
});

router.post("/", async function (req, res, next) {
   try {
      const {
         cli_id,
         dir_id,
         fac_id,
         subtotal,
         iva,
         total,
         cod_status,
         observ,
         fecha,
         dhl,
         idioma,
         moneda,
      } = req.body;
      console.log("Post Factura: ", req.body);

      if (!cli_id || !dir_id || !subtotal || !total || !cod_status) {
         // console.log('cod_status: ', cod_status);
         // console.log('total: ', total);
         // console.log('iva: ', iva);
         // console.log('subtotal: ', subtotal);
         // console.log('dir_id: ', dir_id);
         // console.log('cli_id: ', cli_id);
         return res.status(400).json({
            message: "Falta información para poder darte de alta el Documento",
         });
      }
      if (fac_id !== 0) {
         res.status(400).json({ message: "Error en la información recibida" });
      } else {
         sql = `insert into facturas (cli_id,dir_id,dhl,subtotal,iva,total,cod_status,observ,fecha,idioma,moneda) `;
         sql += `values (${cli_id},${dir_id},${dhl},${subtotal},${iva},${total},${cod_status},'${observ}','${fecha}','${idioma}','${moneda}') RETURNING id`;
      }
      const records = await seq
         .query(sql, {
            //logging: console.log,
            type: QueryTypes.INSERT,
         })
         .then(function (facIdCreated) {
            console.log("facIdCreated: ", facIdCreated);
            res.send(facIdCreated);
         });
      console.log("records: ", records);
      res.send(records);
   } catch (error) {
      console.log("Error:", error);
   }
});
// Cotizacion a Factura
router.post("/cotifac", async function (req, res, next) {
   const transaction = await seq.transaction();
   try {
      const { cli_id, cot_id } = req.body;
      console.log("Post cotifac: ", req.body);

      if (!cli_id || !cot_id) {
         await transaction.rollback();
         return res.status(400).json({
            message:
               "Falta información para poder crear una OC desde una Cotizacion",
         });
      }

      sql = `insert into facturas (id,cli_id,dir_id,dhl,subtotal,iva,total,cod_status,observ,fecha,idioma,moneda,cot_id,cia_id) `;
      sql += `select (select COALESCE(max(id)+1,1)  from facturas ) id, ${cli_id}, 1 , dhl, subtotal, iva, total ,4, observ,fecha, 1, moneda,id,cia_id from cotizacion`;
      sql += ` where id = ${cot_id} RETURNING id`;

      const facIdCreated = await seq.query(sql, {
         transaction,
         type: QueryTypes.INSERT,
      });

      const fac_id = facIdCreated[0][0].id;

      sql2 = `insert into factdet select ${fac_id},orden ,prod_id,precio,cantidad,total from cotizaciondet where cot_id = ${cot_id};`;
      await seq.query(sql2, {
         transaction,
         type: QueryTypes.INSERT,
      });

      // 2026-07-01 uso cotizacioncond con seleccionado = 'S'
      // ---------------------------------------------------
      // Solo paso la cotizacion seleccionada
      // sql3 = `insert into factcond `;
      // sql3 += ` ( fac_id,cond_id,descuento,enganche,meses,interes)`;
      // sql3 += ` select ${fac_id},cond_id,descuento,enganche,meses,interes `;
      // sql3 += ` from cotizacioncond where cot_id = ${cot_id} and seleccionado = 'S';`;
      // await seq.query(sql3, {
      //    transaction,
      //    type: QueryTypes.INSERT,
      // });

      sql4 = `update cotizacion set cli_id = ${cli_id} ,nombre=razsoc,cod_status = 15 `;
      sql4 += ` from clientes `;
      sql4 += ` where cotizacion.id = ${cot_id}`;
      sql4 += ` and clientes.id = ${cli_id}`;
      await seq.query(sql4, {
         transaction,
         type: QueryTypes.UPDATE,
      });

      sql5 =
         "insert into logs (doc_id, tipo_id, usr_id, cod_status,observ,fecha) ";
      sql5 += `select ${fac_id}, 'FAC', vendedor, 1,'Viene de la OC : ${cot_id}',now()`;
      sql5 += ` from cotizacion where id =${cot_id}`;
      await seq.query(sql5, {
         transaction,
         type: QueryTypes.UPDATE,
      });

      await transaction.commit();
      res.status(200).json({ message: "OC Creada" });
   } catch (error) {
      await transaction.rollback();
      res.status(400).json({ message: "Error put cotifac " + error });
   }
});

router.put("/", async function (req, res, next) {
   try {
      const { id, dhl, subtotal, iva, total, observ } = req.body;

      console.log("Put Factura: ", req.body);

      if (!subtotal || !iva || !total) {
         console.log("total: ", total);
         console.log("iva: ", iva);
         console.log("subtotal: ", subtotal);
         return res.send(
            "Aviso: Falta información para poder MODIFICAR de alta el Documento",
         );
      }
      if (id !== 0) {
         sqlDel = `delete from factdet where fac_id = ${id}`;
         sqlfac = `update facturas set `;
         // sql= sql + ` cli_id='${cli_id}',`
         // sql= sql + ` dir_id='${dir_id}',`
         sqlfac = sqlfac + ` dhl='${dhl}',`;
         sqlfac = sqlfac + ` subtotal='${subtotal}',`;
         sqlfac = sqlfac + ` iva='${iva}',`;
         sqlfac = sqlfac + ` total=${total},`;
         sqlfac = sqlfac + ` cod_status=1,`;
         sqlfac = sqlfac + ` observ='${observ}'`;
         sqlfac = sqlfac + ` where id = ${id}`;
      } else {
         return res.send(
            "Falta información numero de factura poder darte de alta el Documento",
         );
      }
      const records = await seq.query(sqlDel, {
         //logging: console.log,
         type: QueryTypes.DELETE,
      });

      const records2 = await seq.query(sqlfac, {
         //logging: console.log,
         type: QueryTypes.UPDATE,
      });
      console.log("sqlDel: ", sqlDel);
      console.log("sqlfac: ", sqlfac);
      res.status(200).json({ message: "OK" });
   } catch (error) {
      res.status(400).json({ message: "Error put FACTURAS" + error });
   }
});

module.exports = router;
