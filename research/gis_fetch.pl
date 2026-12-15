use strict; use JSON::PP; $|=1;
my($out,$url,$where,$extra,$size)=@ARGV; $size||=2000; my $dir=$ENV{GISDIR}; my $last=-1; my $n=0; my $pg=0; my $J=JSON::PP->new->utf8;
# resume
if(-s "$dir/$out.last"){open F,"$dir/$out.last";$last=<F>+0;close F}
open O,">>:raw","$dir/$out.ndj"; 
while(1){ my $j; my $sz=$size;
  for my $t(1..8){ my $f="$dir/$out.tmp"; unlink $f;
    my @c=('curl','-s','-m','90','-o',$f,'-X','POST',"$url/query",'--data-urlencode',"where=objectid>$last AND ($where)",'-d',"orderByFields=objectid&resultRecordCount=$sz&outSR=4326&geometryPrecision=4&f=json&$extra"); system @c;
    my $s=''; if(open F,'<:raw',$f){local $/;$s=<F>;close F} $j=eval{$J->decode($s)}; last if $j&&$j->{features}; print "$out retry $t sz $sz last $last ".substr($s,0,120)."\n"; $j=undef; $sz=int($sz/2) if $sz>250; sleep 3*$t; }
  if(!$j){print "$out FAILED at $last n=$n\n"; exit 1}
  my @f=@{$j->{features}}; last unless @f;
  for(@f){ my $a=$_->{attributes}; my $g=$_->{geometry}||$_->{centroid}; my $id=$a->{objectid}//$a->{OBJECTID}; $last=$id if $id>$last; next unless $g&&defined $g->{x}; my($nm,$en)=($a->{name},$a->{name_en}); print O $J->encode([$g->{x}+0,$g->{y}+0,$a->{amenity}//$a->{place},$nm,$en]),"\n"; $n++ }
  open L,">$dir/$out.last";print L $last;close L; $pg++; print "$out page $pg n=$n last=$last\n" if $pg%10==0; last if @f<$sz && !$j->{exceededTransferLimit};
}
print "$out DONE n=$n\n"; open D,">$dir/$out.done";print D $n;close D;
