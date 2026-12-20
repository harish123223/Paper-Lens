// Optional GE3791 vocabulary. Only matching questions count. The vocabulary
// is a study aid, not an official mapping from questions to units.
export const courseTerms = {
  'Democratic values':['democracy','democratic','democracies'],
  'Equality':[], 'Justice':[], 'Freedom':['liberty'], 'Fraternity':[],
  'Pluralism':[], 'Tolerance':[], 'Respect for all':[], 'Citizen participation':[],
  'French Revolution':[], 'American independence':[], 'Indian freedom movement':['Indian national movement'],
  'Secularism':['secular'], 'State and religion':['state from religion','disassociation','separation of religion'],
  'Religious acceptance':['all faiths','religious tolerance'], 'Non-discrimination':['non discriminatory','nondiscrimination'],
  'Scientific thinking':['scientific method','scientific values'],
  'Inductive reasoning':['inductive'], 'Deductive reasoning':['deductive'],
  'Hypothesis testing':['hypothesis','hypotheses'], 'Evidence':['evidence based'],
  'Skepticism':['scepticism','skeptical'], 'Empiricism':['empirical'],
  'Rationalism':['rational thinking'], 'Scientific temper':[],
  'Social ethics':['ethical reasoning','social problems'], 'Gender bias':['gender inequality','gender discrimination'],
  'Gender violence':['gender based violence','violence against women'],
  'Social discrimination':['discrimination'], 'Constitutional safeguards':['constitutional','constitution','fundamental rights'],
  'Inclusion':['inclusive','inclusivity'], 'Scientific ethics':['research ethics','ethics in science'],
  'Transparency':[], 'Fairness':[], 'Scientific inventions':['scientific innovation'],
  'Scientists and society':['scientist','scientists']
}
export const isEthics = papers => papers.every(p => /ge[\s_-]*3791|human values and ethics/i.test(p.name+' '+p.pages[0].slice(0,1200)))
