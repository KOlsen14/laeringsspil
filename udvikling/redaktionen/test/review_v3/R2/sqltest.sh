P="psql -h /tmp/pg -p 5433 -U postgres -d t -X -q -t -A"
S=11111111-1111-1111-1111-111111111111; T=22222222-2222-2222-2222-222222222222
reset(){ $P -c "delete from students; delete from student_sessions; insert into students values ('$S', $1); insert into student_sessions values ('$T','$S', now()+interval '1 hour');" ; }
gem(){ $P -c "set role anon; select public.rv_gem_fremskridt('$T', \$j\$$1\$j\$::jsonb);" 2>&1; }
vis(){ $P -c "select fremskridt::text from students"; }
