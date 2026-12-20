-- Keep the public catalog and the transactional quote on the same definitions.
create view public.lab_catalog with (security_invoker=true) as
select 'test'::text as kind,t.id,t.code,t.name_ar as ar,t.name_en as en,t.price,t.icon,
       t.home_visit_available as home,t.prep,t.prep_ar,t.prep_en,
       array[t.id] as test_ids, null::jsonb as members
from public.tests t where t.active
union all
select 'package',p.id,p.code,p.name_ar,p.name_en,p.price,'box',
       bool_and(t.home_visit_available),
       case when bool_or(t.prep='fast') then 'fast' when bool_or(t.prep='ask') then 'ask' else 'none' end,
       null,null,array_agg(t.id order by t.id),
       jsonb_agg(jsonb_build_object('code',t.code,'ar',t.name_ar,'en',t.name_en,'price',t.price,
          'prep_ar',t.prep_ar,'prep_en',t.prep_en) order by t.id)
from public.packages p join public.package_items pi on pi.package_id=p.id
left join public.tests t on t.id=pi.test_id and t.active
where p.active group by p.id having count(*)=count(t.id);
revoke all on public.lab_catalog from public,anon,authenticated;
grant select on public.lab_catalog to anon,authenticated;
