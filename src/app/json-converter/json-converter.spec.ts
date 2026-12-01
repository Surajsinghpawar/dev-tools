import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JsonConverter } from './json-converter';

describe('JsonConverter', () => {
  let component: JsonConverter;
  let fixture: ComponentFixture<JsonConverter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JsonConverter],
    }).compileComponents();

    fixture = TestBed.createComponent(JsonConverter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
